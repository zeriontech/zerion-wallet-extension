import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { GlobalPreferences } from 'src/shared/types/GlobalPreferences';
import { normalizeHiddenFungibleIds } from 'src/modules/zerion-api/shared/hiddenFungibleIds';
import { walletPort } from 'src/ui/shared/channels';
import { GLOBAL_PREFERENCES_QUERY_KEY } from 'src/ui/features/preferences/usePreferences';
import { addHiddenFungibleId, canHideMoreFungibles, removeHiddenFungibleId } from './hiddenFungibleIds';

export function useHiddenFungibleIds() {
  const query = useQuery({ queryKey: GLOBAL_PREFERENCES_QUERY_KEY, queryFn: () => walletPort.request<'getGlobalPreferences', undefined, GlobalPreferences>('getGlobalPreferences'), suspense: false });
  const rawHiddenFungibleIds = query.data?.hiddenFungibleIds ?? [];
  return { rawHiddenFungibleIds, hasSeenHideTokenHint: query.data?.hasSeenHideTokenHint ?? false, hiddenFungibleIds: normalizeHiddenFungibleIds(rawHiddenFungibleIds), isReady: query.isSuccess, canHideMore: canHideMoreFungibles(rawHiddenFungibleIds) };
}
export function useHiddenFungibleActions() {
  const client = useQueryClient();
  const { rawHiddenFungibleIds } = useHiddenFungibleIds();
  const mutation = useMutation({
    mutationFn: (hiddenFungibleIds: string[]) => walletPort.request('setGlobalPreferences', { preferences: { hiddenFungibleIds } }),
    onMutate: async (hiddenFungibleIds) => {
      await client.cancelQueries({ queryKey: GLOBAL_PREFERENCES_QUERY_KEY });
      const previous = client.getQueryData<GlobalPreferences>(GLOBAL_PREFERENCES_QUERY_KEY);
      client.setQueryData<GlobalPreferences>(GLOBAL_PREFERENCES_QUERY_KEY, (value) => value ? { ...value, hiddenFungibleIds } : value);
      ['walletGetPortfolio', 'walletGetGroupedPositions', 'walletGetChart', 'walletGetPnl'].forEach((key) => void client.invalidateQueries({ queryKey: [key] }));
      return { previous };
    },
    onError: (_error, _ids, context) => { if (context?.previous) client.setQueryData(GLOBAL_PREFERENCES_QUERY_KEY, context.previous); },
    onSettled: () => client.invalidateQueries({ queryKey: GLOBAL_PREFERENCES_QUERY_KEY }),
  });
  const change = useCallback((id: string, add: boolean) => {
    const next = add ? addHiddenFungibleId(rawHiddenFungibleIds, id) : removeHiddenFungibleId(rawHiddenFungibleIds, id);
    if (!next || next.length === rawHiddenFungibleIds.length) return null;
    mutation.mutate(next);
    return next;
  }, [mutation, rawHiddenFungibleIds]);
  return { hide: (id: string) => change(id, true), unhide: (id: string) => change(id, false), canHideMore: canHideMoreFungibles(rawHiddenFungibleIds) };
}
