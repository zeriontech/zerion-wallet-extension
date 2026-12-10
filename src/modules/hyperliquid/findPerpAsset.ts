import type {
  PerpAssetMarketData,
  PerpMetaAndAssetCtxsResponse,
  PerpUniverseAsset,
} from './api/requests/perp-meta-and-asset-ctxs.types';
export interface PerpAssetEntry {
  index: number;
  universe: PerpUniverseAsset;
  ctx: PerpAssetMarketData;
}
export function findPerpAsset(
  data: PerpMetaAndAssetCtxsResponse | null | undefined,
  coin: string,
): PerpAssetEntry | null {
  if (!data) return null;
  const index = data[0].universe.findIndex((x) => x.name.toLowerCase() === coin.toLowerCase()),
    universe = data[0].universe[index],
    ctx = data[1][index];
  return index < 0 || !universe || !ctx ? null : { index, universe, ctx };
}
