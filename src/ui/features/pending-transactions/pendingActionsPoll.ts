import type { InfiniteData, QueryClient, QueryKey } from '@tanstack/react-query';
import type {
  AddressAction,
  PendingAction,
  Payload,
  Response,
} from 'src/modules/zerion-api/requests/wallet-get-actions';

export const PENDING_POLL_INTERVAL = 3_000;
export const LOCAL_PENDING_FAST_WINDOW_MS = 30_000;
export const LOCAL_PENDING_SLOW_INTERVAL = 10_000;
export const LOCAL_PENDING_MAX_AGE_MS = 300_000;
export const BACKEND_PENDING_SLOW_AFTER_MS = 300_000;
export const BACKEND_PENDING_SLOW_INTERVAL = 30_000;
export const BACKEND_PENDING_SLOWEST_AFTER_MS = 600_000;
export const BACKEND_PENDING_SLOWEST_INTERVAL = 60_000;

export type ActionsData = InfiniteData<Response>;
export type Visibility = {
  isHidden(): boolean;
  subscribe(listener: () => void): () => void;
};
export type LocalPending = {
  getActions(data: ActionsData): { timestamp: number }[];
};

export const documentVisibility: Visibility = {
  isHidden: () => document.visibilityState !== 'visible',
  subscribe(listener) {
    document.addEventListener('visibilitychange', listener);
    return () => document.removeEventListener('visibilitychange', listener);
  },
};

export function canPollPending(params: Payload): boolean {
  return params.includePending === true && !params.cursor;
}

export function getPollPayload(params: Payload, since: number | undefined): Payload {
  return { ...params, cursor: undefined, includePending: true, since };
}

export function hasPollablePending(data: ActionsData | undefined): boolean {
  return Boolean(data?.pages[0]?.pending.length);
}

export function getLocalPendingDelay(
  pending: { timestamp: number }[],
  nowMs: number,
): number | null {
  if (!pending.length) return null;
  const age = nowMs - Math.max(...pending.map(({ timestamp }) => timestamp));
  if (age >= LOCAL_PENDING_MAX_AGE_MS) return null;
  return age < LOCAL_PENDING_FAST_WINDOW_MS ? PENDING_POLL_INTERVAL : LOCAL_PENDING_SLOW_INTERVAL;
}

export function getBackendPendingDelay(ageMs: number): number {
  if (ageMs < BACKEND_PENDING_SLOW_AFTER_MS) return PENDING_POLL_INTERVAL;
  if (ageMs < BACKEND_PENDING_SLOWEST_AFTER_MS) return BACKEND_PENDING_SLOW_INTERVAL;
  return BACKEND_PENDING_SLOWEST_INTERVAL;
}

const isMined = ({ status }: AddressAction) => status === 'confirmed' || status === 'failed';
const seconds = (milliseconds: number) => Math.floor(milliseconds / 1_000);

function newestMined(data: ActionsData): number | undefined {
  let latest: number | undefined;
  for (const page of data.pages) {
    for (const action of page.data) {
      if (isMined(action) && (latest === undefined || action.timestamp > latest)) {
        latest = action.timestamp;
      }
    }
  }
  return latest;
}

export function getPollSince(data: ActionsData): number | undefined {
  const bounds = data.pages[0]?.pending.map(({ timestamp }) => timestamp) ?? [];
  const mined = newestMined(data);
  if (mined !== undefined) bounds.push(mined);
  return bounds.length ? seconds(Math.min(...bounds)) : undefined;
}

function mergePendingList(
  incoming: PendingAction[],
  previous: PendingAction[],
  since: number | undefined,
): PendingAction[] {
  if (since === undefined) return incoming;
  const ids = new Set(incoming.map(({ id }) => id));
  return incoming.concat(
    previous.filter(({ id, timestamp }) => seconds(timestamp) < since && !ids.has(id)),
  );
}

export function mergePendingPoll(
  data: ActionsData,
  response: Response,
  since: number | undefined,
): ActionsData {
  const [head, ...tail] = data.pages;
  if (!head) return data;
  const updates = new Map(response.data.map((action) => [action.id, action]));
  const existing = new Set(data.pages.flatMap(({ data: actions }) => actions.map(({ id }) => id)));
  const additions = response.data.filter(({ id }) => !existing.has(id));
  const pendingLists = response.pendingListsAvailable
    ? {
        pending: mergePendingList(response.pending, head.pending, since),
        unsigned: mergePendingList(response.unsigned, head.unsigned, since),
        pendingListsAvailable: true,
      }
    : {};
  return {
    ...data,
    pages: [
      {
        ...head,
        ...pendingLists,
        data: additions.concat(head.data.map((action) => updates.get(action.id) ?? action)),
      },
      ...tail,
    ],
  };
}

export function reachesLoadedHistory(data: ActionsData, response: Response): boolean {
  if (!response.meta?.pagination.cursor) return true;
  const boundary = newestMined(data);
  return boundary !== undefined && response.data.some(({ timestamp }) => timestamp <= boundary);
}

const noLocalPending: LocalPending = { getActions: () => [] };

export function startPendingActionsPoll({
  queryClient,
  queryKey,
  fetchFirstPage,
  visibility,
  localPending = noLocalPending,
}: {
  queryClient: QueryClient;
  queryKey: QueryKey;
  fetchFirstPage(since: number | undefined): Promise<Response>;
  visibility: Visibility;
  localPending?: LocalPending;
}): () => void {
  let stopped = false;
  let hidden = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let episodeStart = hasPollablePending(queryClient.getQueryData<ActionsData>(queryKey))
    ? Date.now()
    : undefined;

  const pollRef: { current: () => void } = { current: () => {} };
  const schedule = (delay: number) => {
    timer = setTimeout(() => pollRef.current(), delay);
  };

  async function poll() {
    if (stopped) return;
    if (visibility.isHidden()) {
      hidden = true;
      return;
    }
    const data = queryClient.getQueryData<ActionsData>(queryKey);
    if (!data) return;
    const now = Date.now();
    episodeStart = hasPollablePending(data) ? (episodeStart ?? now) : undefined;
    const localDelay = getLocalPendingDelay(localPending.getActions(data), now);
    const backendDelay =
      episodeStart === undefined ? null : getBackendPendingDelay(now - episodeStart);
    const delay =
      localDelay === null
        ? backendDelay
        : backendDelay === null
          ? localDelay
          : Math.min(localDelay, backendDelay);
    if (delay === null) return;
    if (queryClient.isFetching({ queryKey, exact: true })) {
      schedule(PENDING_POLL_INTERVAL);
      return;
    }
    try {
      const since = getPollSince(data);
      const response = await fetchFirstPage(since);
      if (!stopped && queryClient.getQueryData<ActionsData>(queryKey) === data) {
        if (reachesLoadedHistory(data, response)) {
          queryClient.setQueryData(queryKey, mergePendingPoll(data, response, since));
        } else {
          queryClient.setQueryData<ActionsData>(queryKey, {
            pages: data.pages.slice(0, 1),
            pageParams: data.pageParams.slice(0, 1),
          });
          await queryClient.refetchQueries({ queryKey, exact: true });
        }
      }
    } catch {
      // a failed poll is retried on the next tick
    }
    if (!stopped) schedule(delay);
  }

  pollRef.current = poll;

  const unsubscribe = visibility.subscribe(() => {
    if (hidden && !visibility.isHidden()) {
      hidden = false;
      void poll();
    }
  });
  schedule(PENDING_POLL_INTERVAL);

  return () => {
    stopped = true;
    clearTimeout(timer);
    unsubscribe();
  };
}

const polls = new Map<string, { count: number; stop(): void }>();

export function acquirePendingActionsPoll(key: string, start: () => () => void): () => void {
  const current = polls.get(key);
  if (current) current.count += 1;
  else polls.set(key, { count: 1, stop: start() });
  return () => {
    const active = polls.get(key);
    if (!active) return;
    if (--active.count === 0) {
      active.stop();
      polls.delete(key);
    }
  };
}
