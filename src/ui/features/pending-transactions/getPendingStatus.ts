import type { PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';

export const PENDING_STATUS_KINDS = ['inProgress', 'broadcasted', 'readyIn', 'notReadyYet', 'readyToSign'] as const;
export type PendingStatusKind = (typeof PENDING_STATUS_KINDS)[number];
export type PendingStatus =
  | { kind: 'inProgress' }
  | { kind: 'broadcasted'; hash: string }
  | { kind: 'readyIn'; readyAt: number }
  | { kind: 'notReadyYet' }
  | { kind: 'readyToSign' };

export function getPendingStatus(item: PendingAction, nowMs: number): PendingStatus {
  if (item.status === 'pending') {
    const hash = item.acts.map((act) => act.transaction.hash).find(Boolean);
    return hash ? { kind: 'broadcasted', hash } : { kind: 'inProgress' };
  }
  if (item.availableAt == null) return { kind: 'notReadyYet' };
  return item.availableAt > nowMs
    ? { kind: 'readyIn', readyAt: item.availableAt }
    : { kind: 'readyToSign' };
}
