import { normalizeAddress } from '../../../../shared/normalizeAddress';
export type AssetQuery = { isNative: true; id: string | null; address: string | null; currency: string } | { isNative: false; id?: undefined; address: string | null; currency: string };
export const getAssetQueryFungibleId = (query: AssetQuery) => query.isNative ? query.id : query.address == null ? null : normalizeAddress(query.address);
type Waiter = { resolve(value: any | null): void; reject(error: unknown): void };
const batches = new Map<string, { source: string; currency: string; waiters: Map<string, Waiter[]> }>();
let scheduled = false;
const matches = (item: any, id: string) => item.id === id || Object.values(item.implementations || {}).some((implementation: any) => implementation.address != null && normalizeAddress(implementation.address) === id);
const toAsset = (item: any) => ({ asset_code: item.id, id: item.id, name: item.name, symbol: item.symbol, icon_url: item.iconUrl, implementations: item.implementations, is_verified: item.verified, price: item.meta?.price == null ? null : { value: item.meta.price, relative_change_24h: item.meta.relativeChange1d } });
async function request(batch: { source: string; currency: string; waiters: Map<string, Waiter[]> }, ids: string[]) {
  try {
    const api = await import('../../../zerion-api/zerion-api.client');
    const response = await api.ZerionAPI.assetListFungibles({ fungibleIds: ids, currency: batch.currency }, { source: batch.source as any });
    for (const id of ids) { const item = response.data.find((value: any) => matches(value, id)); for (const waiter of batch.waiters.get(id) || []) waiter.resolve(item ? toAsset(item) : null); }
  } catch (error) { for (const id of ids) for (const waiter of batch.waiters.get(id) || []) waiter.reject(error); }
}
function flush() {
  scheduled = false;
  const pending = [...batches.values()]; batches.clear();
  for (const batch of pending) { const ids = [...batch.waiters.keys()]; for (let i = 0; i < ids.length; i += 50) void request(batch, ids.slice(i, i + 50)); }
}
export async function fetchAssetFromAPI(query: AssetQuery, source: string): Promise<any | null> {
  const id = getAssetQueryFungibleId(query); if (!id) return null;
  return new Promise((resolve, reject) => {
    const key = `${source}:${query.currency}`;
    const batch = batches.get(key) || { source, currency: query.currency, waiters: new Map<string, Waiter[]>() };
    batch.waiters.set(id, [...(batch.waiters.get(id) || []), { resolve, reject }]); batches.set(key, batch);
    if (!scheduled) { scheduled = true; setTimeout(flush, 0); }
  });
}
