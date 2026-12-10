import type { PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';

export function countSignablePendingActions(items: PendingAction[], nowMs: number): number {
  return items.reduce(
    (count, item) =>
      count +
      Number(item.status === 'unsigned' && item.availableAt != null && item.availableAt <= nowMs),
    0,
  );
}
