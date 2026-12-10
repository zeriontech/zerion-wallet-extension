import type { PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';

export type RowTransaction = {
  hash?: string | null;
  chain: { id: string };
  sender?: string | null;
  nonce?: number | null;
};
export type MergeRow = {
  acts?: ReadonlyArray<{ transaction?: RowTransaction | null }> | null;
  transaction?: RowTransaction | null;
};
export type LocalRow = MergeRow & { id: string; timestamp: number };
export type PendingListEntry<L extends LocalRow = LocalRow> =
  | { kind: 'local'; action: L }
  | { kind: 'remote'; item: PendingAction };

function sameIdentifier(
  left: string | null | undefined,
  right: string | null | undefined,
): boolean {
  if (!left || !right) return false;
  return left.startsWith('0x') && right.startsWith('0x')
    ? left.toLowerCase() === right.toLowerCase()
    : left === right;
}
export const isSameTxHash = sameIdentifier;

export function matchesSearchQuery(query: string, value: unknown): boolean {
  const text = JSON.stringify(value).toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((part) => text.includes(part));
}

export function getEntryKey(entry: PendingListEntry): string {
  return entry.kind === 'local'
    ? `local:${entry.action.id}`
    : `remote:${entry.item.pendingActionId}`;
}

export function getRowTransactions(row: MergeRow): RowTransaction[] {
  const result = (row.acts ?? []).flatMap((act) => (act?.transaction ? [act.transaction] : []));
  if (row.transaction) result.push(row.transaction);
  return result;
}

function hasMatchingHash(row: MergeRow, hashes: Array<string | null | undefined>) {
  return getRowTransactions(row).some((tx) => hashes.some((hash) => sameIdentifier(tx.hash, hash)));
}

export function isSupersededLocalAction(
  local: MergeRow,
  groups: { actions: MergeRow[]; pending: MergeRow[]; unsigned: MergeRow[] },
): boolean {
  const indexed = [...groups.actions, ...groups.pending, ...groups.unsigned];
  const hashes = indexed.flatMap((row) => getRowTransactions(row).map((tx) => tx.hash));
  if (hasMatchingHash(local, hashes)) return true;
  return getRowTransactions(local).some(
    (candidate) =>
      candidate.nonce != null &&
      groups.actions.some((row) =>
        getRowTransactions(row).some(
          (tx) =>
            tx.nonce != null &&
            tx.nonce >= candidate.nonce! &&
            tx.chain.id === candidate.chain.id &&
            sameIdentifier(tx.sender, candidate.sender),
        ),
      ),
  );
}

export function mergePendingEntries<L extends LocalRow>({
  local,
  pending,
  unsigned,
  searchQuery,
  actions,
}: {
  local: L[];
  pending: PendingAction[];
  unsigned: PendingAction[];
  searchQuery?: string;
  actions: MergeRow[] | undefined;
}): PendingListEntry<L>[] {
  const loaded = (actions ?? []).flatMap((row) => getRowTransactions(row).map((tx) => tx.hash));
  const remote = (item: PendingAction): PendingListEntry<L> => ({ kind: 'remote', item });
  const visibleLocal = local.filter(
    (row) =>
      !isSupersededLocalAction(row, { actions: actions ?? [], pending, unsigned }) &&
      (!searchQuery || matchesSearchQuery(searchQuery, row)),
  );
  const timestamp = (entry: PendingListEntry<L>) =>
    entry.kind === 'local' ? entry.action.timestamp : entry.item.timestamp;
  const compare = (a: PendingListEntry<L>, b: PendingListEntry<L>) =>
    timestamp(b) - timestamp(a) ||
    Number(a.kind === 'local') - Number(b.kind === 'local') ||
    (getEntryKey(a) < getEntryKey(b) ? -1 : getEntryKey(a) > getEntryKey(b) ? 1 : 0);
  const fresh = (row: MergeRow) => !hasMatchingHash(row, loaded);
  const unsignedEntries = unsigned.filter(fresh).map(remote).sort(compare);
  const activeEntries: PendingListEntry<L>[] = [
    ...pending.filter(fresh).map(remote),
    ...visibleLocal.map((action) => ({ kind: 'local' as const, action })),
  ];
  return [...unsignedEntries, ...activeEntries.sort(compare)];
}
