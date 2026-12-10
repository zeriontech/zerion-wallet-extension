import { useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { walletPort } from 'src/ui/shared/channels';
import { queryClient } from 'src/ui/shared/requests/queryClient';
import type { SignedPermit } from 'src/modules/zerion-api/requests/wallet-prepare-permits';
import type { StoredPermit } from 'src/shared/types/ConfidentialPermit';
import { collectPermitsForRequest, getPermitsFingerprint } from 'src/shared/confidential-balances/permits';
const options = (address: string) => ({ queryKey: ['wallet/uiGetConfidentialPermits', address] as const, queryFn: () => walletPort.request<'uiGetConfidentialPermits', { address: string }, StoredPermit[]>('uiGetConfidentialPermits', { address }), staleTime: Infinity });
export function useStoredConfidentialPermits(address: string | null | undefined) { return useQuery({ ...options(address ?? ''), enabled: Boolean(address), suspense: false }); }
export function useWalletByAddress(address: string | null | undefined) {
  const safe = address ?? '';
  return useQuery({ queryKey: ['wallet/uiGetWalletByAddress', safe, null], queryFn: () => walletPort.request<'uiGetWalletByAddress', { address: string; groupId: null }, any>('uiGetWalletByAddress', { address: safe, groupId: null }), staleTime: Infinity, enabled: Boolean(address), suspense: false });
}
export function useConfidentialPermits(addresses: string[]): { permits: SignedPermit[]; fingerprint: string | null; isReady: boolean } {
  const queries = useQueries({ queries: addresses.filter(Boolean).map((address) => ({ ...options(address), suspense: false })) });
  const fingerprintInput = queries.map(({ data }) => data?.map((permit) => permit.signature).join('|') ?? '').join(';');
  const permits = useMemo(() => collectPermitsForRequest(queries.map(({ data }) => data)), [fingerprintInput]);
  return { permits, fingerprint: getPermitsFingerprint(permits), isReady: queries.every(({ isFetched, isError }) => isFetched || isError) };
}
export async function getConfidentialPermits(addresses: string[]): Promise<SignedPermit[]> {
  const lists = await Promise.all(addresses.filter(Boolean).map((address) => queryClient.fetchQuery(options(address)).catch(() => null)));
  return collectPermitsForRequest(lists);
}
export function invalidateConfidentialPermits() { return queryClient.invalidateQueries({ queryKey: ['wallet/uiGetConfidentialPermits'] }); }
