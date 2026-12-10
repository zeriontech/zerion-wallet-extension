import React from 'react';
import type { PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';
import dayjs from 'src/shared/date';

export function isPendingAction(value: object): value is PendingAction {
  return 'pendingActionId' in value;
}

function pendingLabel(item: PendingAction, nowMs: number) {
  if (item.status === 'pending') return 'Pending';
  if (item.availableAt == null) return 'Not ready yet';
  return item.availableAt > nowMs
    ? `Ready to sign ${dayjs(item.availableAt).from(nowMs)}`
    : 'Ready to sign';
}

export function PendingStatusLine({ item, nowMs }: { item: PendingAction; nowMs: number }) {
  return <span>{pendingLabel(item, nowMs)}</span>;
}

export function PendingActionItem({
  item,
  nowMs,
  actions,
}: {
  item: PendingAction;
  nowMs: number;
  actions?: React.ReactNode;
}) {
  return (
    <div data-action-id={item.id}>
      <strong>{item.type.displayValue}</strong>
      <PendingStatusLine item={item} nowMs={nowMs} />
      {actions}
    </div>
  );
}
