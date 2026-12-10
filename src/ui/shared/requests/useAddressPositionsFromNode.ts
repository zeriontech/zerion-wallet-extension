import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Chain } from 'src/modules/networks/Chain';
import { getNetworksStore } from 'src/modules/networks/networks-store.client';
import { persistentQuery } from './queryClientPersistence';
import { fetchAddressPositionFromRpcNode } from './fetchAddressPositionFromRpcNode';
export function useAddressPositionFromRpcNode({ address, chain, staleTime, enabled = true, suspense = true }: { address: string; chain: Chain; staleTime: number; enabled?: boolean; suspense?: boolean }) { return useQuery({ suspense, staleTime, queryKey: persistentQuery(['fetchAddressPositionFromRpcNode/v2', address, chain]), queryFn: async () => { const store = await getNetworksStore(); return fetchAddressPositionFromRpcNode({ address, network: await store.fetchNetworkById(chain.toString()) }); }, enabled: enabled && Boolean(address) }); }
export function useAddressPositionsFromNode(params: Parameters<typeof useAddressPositionFromRpcNode>[0]) { const { data, ...query } = useAddressPositionFromRpcNode(params); return { data: useMemo(() => data ? [data] : data, [data]), ...query }; }
