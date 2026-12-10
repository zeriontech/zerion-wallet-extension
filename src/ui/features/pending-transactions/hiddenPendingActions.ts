import { Store } from 'src/shared/store/store';

export const hiddenPendingActionsStore = new Store<ReadonlySet<string>>(new Set());

export function hidePendingAction(id: string): void {
  const current = hiddenPendingActionsStore.getState();
  if (!current.has(id)) hiddenPendingActionsStore.setState(new Set(current).add(id));
}

export function unhidePendingAction(id: string): void {
  const next = new Set(hiddenPendingActionsStore.getState());
  if (next.delete(id)) hiddenPendingActionsStore.setState(next);
}
