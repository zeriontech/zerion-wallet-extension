import React from 'react';
import type { PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';
import type { LocalAddressAction } from 'src/modules/ethereum/transactions/addressAction';
import type { LocalActionContentRequest } from 'src/modules/ethereum/transactions/addressAction/creators';
import type { PendingListEntry } from '../mergeHistoryActions';
import { ActionItem } from '../ActionItem';
import { PendingActionItem } from '../PendingActionItem';

export function ActionsList({ actions, pendingEntries, nowMs, renderPendingActions, hasMore, isLoading, onLoadMore }: {
  actions: any[];
  pendingEntries: PendingListEntry<LocalAddressAction & { id: string; timestamp: number; status: any }>[];
  nowMs: number;
  renderPendingActions?: (item: PendingAction) => React.ReactNode;
  contentRequests?: Map<string, LocalActionContentRequest>;
  hasMore: boolean;
  isLoading: boolean;
  onLoadMore?(): void;
  targetDate: string | null;
  onChangeDate(date: Date | null): void;
}) {
  return <div>{pendingEntries.length ? <section><h3>Pending</h3>{pendingEntries.map((entry) => entry.kind === 'remote'
    ? <PendingActionItem key={entry.item.pendingActionId} item={entry.item} nowMs={nowMs} actions={renderPendingActions?.(entry.item)} />
    : <ActionItem key={entry.action.id} addressAction={entry.action as any} testnetMode={false} />)}</section> : null}
    {actions.map((action) => <ActionItem key={action.id} addressAction={action} testnetMode={false} />)}
    {isLoading ? <p>Loading...</p> : hasMore ? <button onClick={onLoadMore}>Load More</button> : null}</div>;
}
