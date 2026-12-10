import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Chain } from 'src/modules/networks/Chain';
import { getNetworksStore } from 'src/modules/networks/networks-store.client';
import { fetchAddressPositionFromRpcNode } from './fetchAddressPositionFromRpcNode';
import { fungiblePositionToAddressPosition } from './shared/fungiblePositionToAddressPosition';
export function useAddressPositionsFromNode2({ address, chain, staleTime = 20000, enabled = true }: { address: string; chain: Chain; currency: string; staleTime?: number; enabled?: boolean }) { const query = useQuery({ queryKey: ['useAddressPositionsFromNode2', address, chain], queryFn: async () => { const store = await getNetworksStore(); return fetchAddressPositionFromRpcNode({ address, network: await store.fetchNetworkById(chain.toString()) }); }, enabled: enabled && Boolean(address), staleTime }); const data = useMemo(() => query.data ? [query.data] : [], [query.data]); void fungiblePositionToAddressPosition; return { data, isLoading: query.isLoading, isError: query.isError, refetch: query.refetch }; }
