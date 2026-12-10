import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { walletPort } from '../channels';
import { queryClient } from '../requests/queryClient';
const QUERY_KEY = ['wallet/getCurrentAddress'];
const queryFn = async () => await walletPort.request('getCurrentAddress') as string || null;
export function readCachedCurrentAddress() { return queryClient.getQueryData<Awaited<ReturnType<typeof queryFn>>>(QUERY_KEY); }
export function useAddressParams() { const query = useQuery({ queryKey: QUERY_KEY, queryFn }); const address = query.data || ''; const normalized = normalizeAddress(address); return { params: useMemo(() => ({ address: normalized }), [normalized]), singleAddressNormalized: normalized, maybeSingleAddress: address || null, singleAddress: address, ready: Boolean(address), isLoading: query.isLoading, refetch: query.refetch }; }
