import { useQuery } from '@tanstack/react-query';
import type { Asset } from 'src/defi-sdk.types';
import type { LocalActionContentRequest } from 'src/modules/ethereum/transactions/addressAction/creators';
import {
  fetchAssetFromAPI,
  getAssetQueryFungibleId,
  type AssetQuery,
} from 'src/modules/ethereum/transactions/addressAction/fetchAssetFromAPI';
import type { NetworksSource } from 'src/modules/zerion-api/shared';
import { queryClient } from 'src/ui/shared/requests/queryClient';

const queryKey = (asset: AssetQuery, source: NetworksSource) =>
  ['localActionAsset', getAssetQueryFungibleId(asset), asset.currency, source] as const;

export function useLocalActionAsset(
  request: LocalActionContentRequest,
  source: NetworksSource,
  { enabled }: { enabled: boolean },
) {
  return useQuery({
    queryKey: queryKey(request.assetQuery, source),
    queryFn: () => fetchAssetFromAPI(request.assetQuery, source),
    enabled,
    suspense: false,
    useErrorBoundary: false,
    staleTime: 300000,
  });
}

export function getLocalActionSearchTerms(
  request: LocalActionContentRequest,
  source: NetworksSource,
): string[] {
  const cached = queryClient.getQueryData<Asset | null>(queryKey(request.assetQuery, source));
  return [getAssetQueryFungibleId(request.assetQuery), cached?.name, cached?.symbol].filter(
    (value): value is string => Boolean(value),
  );
}
