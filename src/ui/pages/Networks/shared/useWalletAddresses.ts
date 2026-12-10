import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { walletPort } from 'src/ui/shared/channels';
import type { WalletGroup } from 'src/shared/types/WalletGroup';

export function useWalletAddresses() {
  const query = useQuery({
    queryKey: ['wallet/uiGetWalletGroups'],
    queryFn: (): Promise<WalletGroup[]> => walletPort.request('uiGetWalletGroups', undefined),
    useErrorBoundary: true,
  });
  const data = useMemo(
    () => query.data?.flatMap((group) => group.walletContainer.wallets.map(({ address }) => address)) ?? null,
    [query.data],
  );
  return { ...query, data };
}
