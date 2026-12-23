import { useQuery } from '@tanstack/react-query';
import { perpReferral } from '../api/requests/perp-referral.client';

export const REFERRAL_QUERY_KEY = 'hyperliquid/referral';

export function useReferral(
  { address }: { address: string },
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: [REFERRAL_QUERY_KEY, address],
    queryFn: () => perpReferral({ address }),
    retry: 0,
    suspense: false,
    enabled: Boolean(enabled && address),
    staleTime: 60_000,
  });
}
