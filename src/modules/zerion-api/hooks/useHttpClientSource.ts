import type { NetworksSource } from '../shared';
import { usePreferences } from 'src/ui/features/preferences';
export function useHttpClientSource(): NetworksSource {
  return usePreferences().preferences?.testnetMode?.on ? 'testnet' : 'mainnet';
}
