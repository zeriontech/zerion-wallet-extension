import type {
  ActionType,
  AddressAction,
  PendingAction,
} from 'src/modules/zerion-api/requests/wallet-get-actions';

type RowTransaction = {
  hash?: string | null;
  chain: { id: string };
  sender?: string | null;
  nonce?: number | null;
};
type MergeRow = {
  acts?: ReadonlyArray<{ transaction?: RowTransaction | null }> | null;
  transaction?: RowTransaction | null;
};
type LocalHistoryRow = MergeRow & {
  id: string;
  timestamp: number;
  status: AddressAction['status'];
};
export type PendingListEntry<L extends LocalHistoryRow> =
  | { kind: 'local'; action: L }
  | { kind: 'remote'; item: PendingAction };

export type PendingRowFilters = {
  chain?: string;
  searchQuery?: string;
  actionTypes?: ActionType[];
};

function transactions(row: MergeRow): RowTransaction[] {
  const result = (row.acts ?? []).flatMap((act) => (act?.transaction ? [act.transaction] : []));
  if (row.transaction) result.push(row.transaction);
  return result;
}

function sameId(a?: string | null, b?: string | null) {
  if (!a || !b) return false;
  return a.startsWith('0x') && b.startsWith('0x') ? a.toLowerCase() === b.toLowerCase() : a === b;
}

function superseded(
  local: MergeRow,
  indexed: MergeRow[],
  pending: MergeRow[],
  unsigned: MergeRow[],
) {
  const allHashes = [...indexed, ...pending, ...unsigned].flatMap((row) =>
    transactions(row).map((transaction) => transaction.hash),
  );
  return transactions(local).some(
    (localTx) =>
      allHashes.some((hash) => sameId(localTx.hash, hash)) ||
      indexed.some((row) =>
        transactions(row).some(
          (tx) =>
            localTx.nonce != null &&
            tx.nonce != null &&
            tx.chain.id === localTx.chain.id &&
            sameId(tx.sender, localTx.sender) &&
            tx.nonce >= localTx.nonce,
        ),
      ),
  );
}

function matchesSearch(query: string, value: unknown) {
  const text = JSON.stringify(value).toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

export function filterPendingRows(
  rows: PendingAction[],
  { chain, searchQuery, actionTypes }: PendingRowFilters,
  hiddenIds: ReadonlySet<string>,
): PendingAction[] {
  return rows.filter((row) => {
    if (hiddenIds.has(row.pendingActionId)) return false;
    if (chain && !transactions(row).some((transaction) => transaction.chain.id === chain))
      return false;
    if (searchQuery && !matchesSearch(searchQuery, row)) return false;
    return (
      !actionTypes?.length ||
      actionTypes.includes(row.type.value) ||
      row.acts.some((act) => actionTypes.includes(act.type.value))
    );
  });
}

function loadedHash(row: MergeRow, loaded: MergeRow[]) {
  const hashes = loaded.flatMap((item) =>
    transactions(item).map((transaction) => transaction.hash),
  );
  return transactions(row).some((transaction) =>
    hashes.some((hash) => sameId(hash, transaction.hash)),
  );
}

function timestamp<L extends LocalHistoryRow>(entry: PendingListEntry<L>) {
  return entry.kind === 'local' ? entry.action.timestamp : entry.item.timestamp;
}

function entryKey<L extends LocalHistoryRow>(entry: PendingListEntry<L>) {
  return entry.kind === 'local'
    ? `local:${entry.action.id}`
    : `remote:${entry.item.pendingActionId}`;
}

function sortEntries<L extends LocalHistoryRow>(entries: PendingListEntry<L>[]) {
  return entries.sort((a, b) => {
    const byTime = timestamp(b) - timestamp(a);
    if (byTime) return byTime;
    if (a.kind !== b.kind) return a.kind === 'remote' ? -1 : 1;
    const keyA = entryKey(a);
    const keyB = entryKey(b);
    return keyA < keyB ? -1 : keyA > keyB ? 1 : 0;
  });
}

export function mergeHistoryActions<L extends LocalHistoryRow>({
  local,
  actions,
  pending,
  unsigned,
  hiddenIds,
  filters,
  contentFiltered,
}: {
  local: L[];
  actions: AddressAction[] | undefined;
  pending: PendingAction[];
  unsigned: PendingAction[];
  hiddenIds: ReadonlySet<string>;
  filters: PendingRowFilters;
  contentFiltered: boolean;
}): { pending: PendingListEntry<L>[]; history: (L | AddressAction)[] } {
  const indexed = actions ?? [];
  const newest = indexed.at(0)?.timestamp ?? 0;
  const keptLocal = actions
    ? local.filter((row) => {
        const hasIdentity = transactions(row).some((tx) => tx.sender != null && tx.nonce != null);
        const timestampOkay =
          row.status === 'pending' || !(contentFiltered || !hasIdentity) || newest < row.timestamp;
        return timestampOkay && !superseded(row, indexed, pending, unsigned);
      })
    : [];
  const remotePending = filterPendingRows(pending, filters, hiddenIds).filter(
    (row) => !loadedHash(row, indexed),
  );
  const remoteUnsigned = filterPendingRows(unsigned, filters, hiddenIds).filter(
    (row) => !loadedHash(row, indexed),
  );
  const localPending = keptLocal.filter(
    (row) => row.status === 'pending' && !superseded(row, indexed, pending, unsigned),
  );
  const toRemote = (item: PendingAction): PendingListEntry<L> => ({ kind: 'remote', item });
  const mergedPending = [
    ...sortEntries(remoteUnsigned.map(toRemote)),
    ...sortEntries([
      ...remotePending.map(toRemote),
      ...localPending.map((action): PendingListEntry<L> => ({ kind: 'local', action })),
    ]),
  ];
  const history: (L | AddressAction)[] = [
    ...keptLocal.filter((row) => row.status !== 'pending'),
    ...indexed,
  ].sort((a, b) => b.timestamp - a.timestamp);
  return { pending: mergedPending, history };
}
