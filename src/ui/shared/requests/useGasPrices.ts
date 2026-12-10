import { useQuery } from '@tanstack/react-query';
import { fetchGasPrice } from 'src/modules/ethereum/transactions/gasPrices/requests';
import type { Chain } from 'src/modules/networks/Chain';
import { getNetworksStore } from 'src/modules/networks/networks-store.client';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import { queryClient } from './queryClient';
const QUERY_NAME = 'defi-sdk/gasPrices';
export async function queryGasPrices(chain: Chain) { return queryClient.fetchQuery({ queryKey: [QUERY_NAME, chain, 'mainnet'], queryFn: async () => fetchGasPrice({ network: await (await getNetworksStore()).fetchNetworkById(chain.toString()), source: 'mainnet', apiClient: ZerionAPI }), staleTime: 10000 }); }
export function useGasPrices(chain: Chain | null, { suspense = false, refetchInterval, keepPreviousData }: { suspense?: boolean; refetchInterval?: number; keepPreviousData?: boolean } = {}) { return useQuery({ queryKey: [QUERY_NAME, chain], queryFn: () => chain ? queryGasPrices(chain) : null, enabled: Boolean(chain), suspense, refetchInterval, keepPreviousData, staleTime: 10000 }); }
