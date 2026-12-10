import dayjs from 'src/shared/date';
import type { PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';
import { getPendingStatus } from './getPendingStatus';

export function getPendingStatusLabel(item: PendingAction, nowMs: number): string {
  const status = getPendingStatus(item, nowMs);
  if (status.kind === 'readyToSign') return 'Ready to sign';
  if (status.kind === 'readyIn') return `Ready to sign ${dayjs(status.readyAt).from(nowMs)}`;
  if (status.kind === 'notReadyYet') return 'Not ready yet';
  return 'Pending';
}
