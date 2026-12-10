import { useQuery } from '@tanstack/react-query';
import { walletPort } from 'src/ui/shared/channels';
import type { RemoteConfig } from './types';

export function useRemoteConfigValue<Key extends keyof RemoteConfig>(key: Key) {
  return useQuery({
    queryKey: ['wallet/getRemoteConfigValue', key],
    queryFn: async () =>
      (await walletPort.request('getRemoteConfigValue', { key })) as RemoteConfig[Key],
    useErrorBoundary: false,
    staleTime: 10_000,
    suspense: false,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
}
