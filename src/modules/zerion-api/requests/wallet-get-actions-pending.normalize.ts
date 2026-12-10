import type { ActionChain, PendingAct, PendingAction, PendingActionStatus, PendingActionWire, PendingActWire, Response, WalletActionsWireResponse } from './wallet-get-actions';
export const PENDING_ACTION_STATUSES = ['pending', 'unsigned'] as const;
const emptyChain: ActionChain = { id: '', name: '', iconUrl: null };
const milliseconds = (value: number | null | undefined) => value == null ? null : value * 1000;
function normalizeActs(acts: PendingActWire[]): PendingAct[] {
  const chain = acts.find((x) => x.transaction)?.transaction?.chain ?? emptyChain;
  return acts.map((x) => ({ ...x, status: x.status ?? '', transaction: x.transaction ? { ...x.transaction, hash: x.transaction.hash ?? '' } : { chain, hash: '', explorerUrl: null } }));
}
export function normalizePendingList(rows: PendingActionWire[] | null | undefined, list: PendingActionStatus): PendingAction[] {
  const result: PendingAction[] = [];
  for (const row of rows ?? []) {
    if (typeof row.id !== 'string' || !row.id || ![undefined, null, '', list].includes(row.status)) continue;
    if (!Array.isArray(row.acts)) { console.warn(`Pending action ${row.id} has no acts array, dropped`); continue; }
    result.push({ ...row, status: list, pendingActionId: row.id, acts: normalizeActs(row.acts), timestamp: row.timestamp * 1000, availableAt: milliseconds(row.availableAt), expiresAt: milliseconds(row.expiresAt) });
  }
  return result;
}
export function normalizePendingLists(wire: Pick<WalletActionsWireResponse, 'pending' | 'unsigned'>): Pick<Response, 'pending' | 'unsigned' | 'pendingListsAvailable'> {
  return { pending: normalizePendingList(wire.pending, 'pending'), unsigned: normalizePendingList(wire.unsigned, 'unsigned'), pendingListsAvailable: Array.isArray(wire.pending) && Array.isArray(wire.unsigned) };
}
