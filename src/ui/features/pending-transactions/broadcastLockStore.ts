import { Store } from 'src/shared/store/store';
import type { PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';
import { hidePendingAction, unhidePendingAction } from './hiddenPendingActions';
import { getRowTransactions } from './mergePendingEntries';

export const broadcastLockStore = new Store<ReadonlySet<string>>(new Set());

export function lockBroadcastRow(id: string): void {
  hidePendingAction(id);
  broadcastLockStore.setState(new Set(broadcastLockStore.getState()).add(id));
}

export function reconcileBroadcastLocks({ pending, unsigned }: { pending: PendingAction[]; unsigned: PendingAction[] }): void {
  const locked = broadcastLockStore.getState();
  const next = new Set(locked);
  for (const id of locked) {
    if (unsigned.some((item) => item.pendingActionId === id)) continue;
    const item = pending.find((candidate) => candidate.pendingActionId === id);
    if (!item || getRowTransactions(item).some((tx) => Boolean(tx.hash))) {
      next.delete(id);
      unhidePendingAction(id);
    }
  }
  if (next.size !== locked.size) broadcastLockStore.setState(next);
}

export function createPendingRowEffects(refetch: () => void) {
  return {
    onBroadcast(item: PendingAction) { lockBroadcastRow(item.pendingActionId); refetch(); },
    onDismissed(item: PendingAction) { hidePendingAction(item.pendingActionId); refetch(); },
  };
}
