import React from 'react';
import type { PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';

export function PendingActionButtons({
  item,
  nowMs,
  placement,
  onSettled,
}: {
  item: PendingAction;
  nowMs: number;
  placement: 'row' | 'actionInfo';
  onSettled(): void;
}) {
  const ready = item.status === 'unsigned' && item.availableAt != null && item.availableAt <= nowMs;
  if (!ready) return null;
  return (
    <span data-placement={placement}>
      <button onClick={onSettled}>Sign</button>
      {placement === 'actionInfo' ? <button onClick={onSettled}>Dismiss</button> : null}
    </span>
  );
}
