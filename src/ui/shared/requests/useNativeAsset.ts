import { useQuery } from '@tanstack/react-query';
import type { Chain } from 'src/modules/networks/Chain';
import type { BackendSourceParams } from 'src/modules/zerion-api/shared';
import { getNetworksStore } from 'src/modules/networks/networks-store.client';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
export function useNativeAssetId(chain: Chain) { const query = useQuery({ queryKey: ['network', chain], queryFn: () => getNetworksStore().then((store) => store.fetchNetworkById(chain.toString())) }); return query.data?.baseAsset?.id; }
export function useNativeAsset(chain: Chain, { source }: BackendSourceParams) { const id = useNativeAssetId(chain); const query = useQuery({ queryKey: ['assetListFungibles/nativeAsset', id, source], queryFn: async () => id ? (await ZerionAPI.assetListFungibles({ fungibleIds: [id], currency: 'usd' }, { source })).data.find((item) => item.id === id) ?? null : null, enabled: Boolean(id), staleTime: 20000 }); return { ...query, isLoading: query.isInitialLoading, value: query.data ?? null }; }
