import { useMemo } from 'react';
import BigNumber from 'bignumber.js';
import type { Chain } from 'src/modules/networks/Chain';
import { baseToCommon } from 'src/shared/units/convert';
import { useAddressPositionFromRpcNode } from './useAddressPositionsFromNode';
export function useNativeBalance({ address, chain, suspense, staleTime }: { address: string; chain: Chain; staleTime: number; suspense?: boolean }) { const query = useAddressPositionFromRpcNode({ address, chain, suspense, staleTime }); return useMemo(() => { const position = query.data ?? null; const decimals = position?.asset.decimals ?? 0; return { isLoading: query.isLoading, data: { valueCommon: position?.quantity ? baseToCommon(new BigNumber(position.quantity), decimals) : query.isSuccess ? new BigNumber(0) : null, position } }; }, [query.data, query.isLoading, query.isSuccess]); }
