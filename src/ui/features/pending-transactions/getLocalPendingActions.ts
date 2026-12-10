import type { InfiniteData } from '@tanstack/react-query';
import type {
  AddressAction,
  PendingAction,
  Payload,
  Response,
} from 'src/modules/zerion-api/requests/wallet-get-actions';
import {
  getRowTransactions,
  isSupersededLocalAction,
  type LocalRow,
  type MergeRow,
} from './mergePendingEntries';

export type LocalHistoryRow = Omit<LocalRow, 'acts'> & {
  status: AddressAction['status'];
  content?: AddressAction['content'];
  acts?: ReadonlyArray<{
    transaction?: LocalRow['transaction'];
    content?: AddressAction['content'];
  }> | null;
};

const hasFungible = (content: AddressAction['content'] | undefined) =>
  Boolean(
    content?.transfers?.some(({ fungible }) => fungible) ||
      content?.approvals?.some(({ fungible }) => fungible),
  );

export function filterLocalByAssetTypes<T extends LocalHistoryRow>(
  actions: T[],
  assetTypes: ('fungible' | 'nft')[] | undefined,
): T[] {
  if (assetTypes?.length !== 1) return actions;
  if (assetTypes[0] === 'nft') return [];
  return actions.filter((action) =>
    [action.content, ...(action.acts?.map(({ content }) => content) ?? [])].some(hasFungible),
  );
}

export function getLocalPendingActions<T extends LocalHistoryRow>({
  localActions,
  actions,
  pending,
  unsigned,
  contentFiltered,
}: {
  localActions: T[];
  actions: (MergeRow & { timestamp: number })[] | undefined;
  pending: PendingAction[];
  unsigned: PendingAction[];
  contentFiltered: boolean;
}): T[] {
  if (!actions) return [];
  const newest = actions[0]?.timestamp ?? 0;
  return localActions.filter((local) => {
    const identityKnown = getRowTransactions(local).some(
      ({ sender, nonce }) => sender != null && nonce != null,
    );
    const needsLoadedRange = local.status !== 'pending' && (contentFiltered || !identityKnown);
    return (
      (!needsLoadedRange || local.timestamp > newest) &&
      !isSupersededLocalAction(local, { actions, pending, unsigned })
    );
  });
}

export function hasContentFilter(params: Payload): boolean {
  return Boolean(
    params.actionTypes?.length ||
      params.assetTypes?.length ||
      params.fungibleId ||
      params.searchQuery,
  );
}

export function getRequestLocalPending<T extends LocalHistoryRow>(
  params: Payload,
  localActions: T[],
  data: InfiniteData<Response> | undefined,
): T[] {
  const local = params.chain
    ? localActions.filter((action) =>
        getRowTransactions(action).some(({ chain }) => chain.id === params.chain),
      )
    : localActions;
  return getLocalPendingActions({
    localActions: local,
    actions: data?.pages.flatMap(({ data: actions }) => actions),
    pending: data?.pages[0]?.pending ?? [],
    unsigned: data?.pages[0]?.unsigned ?? [],
    contentFiltered: hasContentFilter(params),
  });
}
