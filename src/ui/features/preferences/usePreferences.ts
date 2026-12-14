import { isCancelledError, useQuery } from '@tanstack/react-query';
import type { WalletRecord } from 'src/shared/types/WalletRecord';
import { walletPort } from 'src/ui/shared/channels';
import { useOptimisticMutation } from 'src/ui/shared/requests/useOptimisticMutation';
import type { GlobalPreferences } from 'src/shared/types/GlobalPreferences';
import { queryClient } from 'src/ui/shared/requests/queryClient';

type Preferences = WalletRecord['publicPreferences'];

async function setPreferences(preferences: Preferences) {
  await walletPort.request('setPreferences', { preferences });
}

export async function getPreferences() {
  try {
    return await queryClient.fetchQuery({
      queryKey: ['wallet/getPreferences'],
      queryFn: () => walletPort.request('getPreferences'),
    });
  } catch (error) {
    // A concurrent preferences write (for example saving the swap onboarding
    // flag on the same tap that starts a simulation) cancels an in-flight
    // fetch for this key. That must not fail the read: the cache still holds
    // the last known preferences, so return them instead of aborting the
    // caller (a cancelled security simulation would otherwise skip the check).
    if (isCancelledError(error)) {
      const cached = queryClient.getQueryData<Preferences>(['wallet/getPreferences']);
      if (cached) {
        return cached;
      }
    }
    throw error;
  }
}

export function usePreferences() {
  const query = useQuery({
    queryKey: ['wallet/getPreferences'],
    queryFn: () => walletPort.request('getPreferences'),
    useErrorBoundary: true,
    suspense: true,
  });
  const mutation = useOptimisticMutation(setPreferences, {
    relatedQueryKey: ['wallet/getPreferences'],
    onMutate: ({ client, variables }) => {
      client.setQueryData<Preferences>(['wallet/getPreferences'], (preferences) => ({
        ...preferences,
        ...variables,
      }));
    },
  });
  return {
    query,
    preferences: query.data,
    mutation,
    setPreferences: mutation.mutate,
  };
}

async function setGlobalPreferences(preferences: GlobalPreferences) {
  await walletPort.request('setGlobalPreferences', { preferences });
}

export const GLOBAL_PREFERENCES_QUERY_KEY = ['wallet/getGlobalPreferences'];

export async function fetchGlobalPreferences() {
  return queryClient.fetchQuery({
    queryKey: GLOBAL_PREFERENCES_QUERY_KEY,
    queryFn: () => walletPort.request('getGlobalPreferences'),
  });
}

export function useGlobalPreferences() {
  const query = useQuery({
    queryKey: GLOBAL_PREFERENCES_QUERY_KEY,
    queryFn: () => walletPort.request('getGlobalPreferences'),
    useErrorBoundary: true,
    suspense: true,
  });

  const mutation = useOptimisticMutation(setGlobalPreferences, {
    relatedQueryKey: ['wallet/getGlobalPreferences'],
    onMutate: ({ client, variables }) =>
      client.setQueryData<GlobalPreferences>(
        ['wallet/getGlobalPreferences'],
        (globalPreferences) => ({ ...globalPreferences, ...variables }),
      ),
  });
  return {
    query,
    globalPreferences: query.data,
    mutation,
    setGlobalPreferences: mutation.mutate,
    setGlobalPreferencesAsync: mutation.mutateAsync,
  };
}
