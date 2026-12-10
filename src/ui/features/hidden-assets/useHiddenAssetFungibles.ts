import { useQuery } from '@tanstack/react-query';
import type { Fungible } from 'src/modules/zerion-api/types/Fungible';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import { useHttpClientSource } from 'src/modules/zerion-api/hooks/useHttpClientSource';
export const ASSET_LOOKUP_BATCH_SIZE = 50;
export async function fetchFungiblesByIds(
  ids: string[],
  currency: string,
  source: 'mainnet' | 'testnet',
): Promise<Fungible[]> {
  const requests = Array.from(
    { length: Math.ceil(ids.length / ASSET_LOOKUP_BATCH_SIZE) },
    (_, index) =>
      ZerionAPI.assetListFungibles(
        {
          fungibleIds: ids.slice(
            index * ASSET_LOOKUP_BATCH_SIZE,
            (index + 1) * ASSET_LOOKUP_BATCH_SIZE,
          ),
          currency,
        },
        { source },
      ),
  );
  return (await Promise.all(requests)).flatMap(({ data }) => data ?? []);
}
export function useHiddenAssetFungibles(ids: string[], currency: string) {
  const source = useHttpClientSource();
  return useQuery({
    queryKey: ['hiddenAssetFungibles', ids, currency, source],
    queryFn: () => fetchFungiblesByIds(ids, currency, source),
    enabled: ids.length > 0,
    staleTime: 20_000,
    suspense: false,
  });
}
