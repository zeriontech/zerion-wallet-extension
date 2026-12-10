import { useMemo } from 'react';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { Networks } from 'src/modules/networks/Networks';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
import { usePreferences } from 'src/ui/features/preferences';

export function useVisiblePinnedNetworks(
  networks: Networks | null | undefined,
  standard: BlockchainType | 'all' = 'all',
): NetworkInfo[] {
  const { preferences } = usePreferences();
  const testnet = Boolean(preferences?.testnetMode?.on);
  return useMemo(
    () => networks?.getPinnedNetworks(standard).filter((item) => Boolean(item.testnet) === testnet && !item.hidden) ?? [],
    [networks, standard, testnet],
  );
}
