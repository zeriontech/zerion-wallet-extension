import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { GlobalPreferences } from 'src/shared/types/GlobalPreferences';
import { walletPort } from 'src/ui/shared/channels';
import { GLOBAL_PREFERENCES_QUERY_KEY } from 'src/ui/features/preferences/usePreferences';
import { useHiddenFungibleIds } from './useHiddenFungibles';
export function useHideTokenHint() {
  const client = useQueryClient();
  const { hasSeenHideTokenHint, isReady } = useHiddenFungibleIds();
  const mutation = useMutation({
    mutationFn: () =>
      walletPort.request('setGlobalPreferences', { preferences: { hasSeenHideTokenHint: true } }),
    onMutate: async () => {
      await client.cancelQueries({ queryKey: GLOBAL_PREFERENCES_QUERY_KEY });
      const previous = client.getQueryData<GlobalPreferences>(GLOBAL_PREFERENCES_QUERY_KEY);
      client.setQueryData<GlobalPreferences>(GLOBAL_PREFERENCES_QUERY_KEY, (value) =>
        value ? { ...value, hasSeenHideTokenHint: true } : value,
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) client.setQueryData(GLOBAL_PREFERENCES_QUERY_KEY, context.previous);
    },
    onSettled: () => client.invalidateQueries({ queryKey: GLOBAL_PREFERENCES_QUERY_KEY }),
  });
  return { hasSeenHideTokenHint, isReady, markSeen: mutation.mutate };
}
