import { useQuery } from '@tanstack/react-query';
import type { WalletRecord } from 'src/shared/types/WalletRecord';
import type { GlobalPreferences } from 'src/shared/types/GlobalPreferences';
import { walletPort } from 'src/ui/shared/channels';
import { queryClient } from 'src/ui/shared/requests/queryClient';
import { useOptimisticMutation } from 'src/ui/shared/requests/useOptimisticMutation';

type Preferences = WalletRecord['publicPreferences'];
const PREFERENCES_KEY = ['wallet/getPreferences'];
export const GLOBAL_PREFERENCES_QUERY_KEY = ['wallet/getGlobalPreferences'];
const updateCached = <T,>(client: typeof queryClient, key: string[], variables: Partial<T>) =>
  client.setQueryData<T>(key, (current) => ({ ...current, ...variables } as T));

export async function getPreferences() {
  return queryClient.fetchQuery({ queryKey: PREFERENCES_KEY, queryFn: () => walletPort.request<'getPreferences', undefined, Preferences>('getPreferences') });
}
export function usePreferences() {
  const query = useQuery({ queryKey: PREFERENCES_KEY, queryFn: () => walletPort.request<'getPreferences', undefined, Preferences>('getPreferences'), useErrorBoundary: true, suspense: true });
  const mutation = useOptimisticMutation(
    (preferences: Preferences) => walletPort.request('setPreferences', { preferences }),
    { relatedQueryKey: PREFERENCES_KEY, onMutate: ({ client, variables }) => updateCached(client, PREFERENCES_KEY, variables) },
  );
  return { query, preferences: query.data, mutation, setPreferences: mutation.mutate };
}
export async function fetchGlobalPreferences() {
  return queryClient.fetchQuery({ queryKey: GLOBAL_PREFERENCES_QUERY_KEY, queryFn: () => walletPort.request<'getGlobalPreferences', undefined, GlobalPreferences>('getGlobalPreferences') });
}
export function useGlobalPreferences() {
  const query = useQuery({ queryKey: GLOBAL_PREFERENCES_QUERY_KEY, queryFn: () => walletPort.request<'getGlobalPreferences', undefined, GlobalPreferences>('getGlobalPreferences'), useErrorBoundary: true, suspense: true });
  const mutation = useOptimisticMutation(
    (preferences: GlobalPreferences) => walletPort.request('setGlobalPreferences', { preferences }),
    { relatedQueryKey: GLOBAL_PREFERENCES_QUERY_KEY, onMutate: ({ client, variables }) => updateCached(client, GLOBAL_PREFERENCES_QUERY_KEY, variables) },
  );
  return { query, globalPreferences: query.data, mutation, setGlobalPreferences: mutation.mutate, setGlobalPreferencesAsync: mutation.mutateAsync };
}
