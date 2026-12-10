import { useQuery } from '@tanstack/react-query';
import type { RemoteConfig } from '../types';
import { fetchRemoteConfig } from './firebase';

export function useFirebaseConfig<Key extends keyof RemoteConfig>(
  keys: Key[],
  options: { suspense?: boolean; enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: ['fetchRemoteConfig', keys],
    queryFn: () => fetchRemoteConfig(keys),
    retry: 0,
    refetchOnWindowFocus: false,
    staleTime: 20_000,
    suspense: options.suspense ?? false,
    enabled: options.enabled ?? true,
  });
}
