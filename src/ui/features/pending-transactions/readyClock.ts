import type { PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';

export const MAX_TIMEOUT_MS = 2_147_483_647;
export const READY_TICK_MS = 60_000;

export function getNextReadyDelay(items: PendingAction[], nowMs: number): number | null {
  const times = items
    .filter(
      (item) => item.status === 'unsigned' && item.availableAt != null && item.availableAt > nowMs,
    )
    .map((item) => item.availableAt as number);
  return times.length ? Math.min(MAX_TIMEOUT_MS, Math.min(...times) - nowMs) : null;
}

export function armReadyClock(
  items: PendingAction[],
  sampledAt: number,
  onTick: () => void,
): () => void {
  const delay = getNextReadyDelay(items, sampledAt);
  if (delay == null) return () => undefined;
  const timer = setTimeout(onTick, Math.max(0, sampledAt + delay - Date.now()));
  return () => clearTimeout(timer);
}

export function watchReadyClock(
  items: PendingAction[],
  onSample: (nowMs: number) => void,
): () => void {
  const sample = Date.now();
  onSample(sample);
  if (getNextReadyDelay(items, sample) == null) return () => undefined;
  const timer = setInterval(() => {
    const now = Date.now();
    if (getNextReadyDelay(items, now) == null) clearInterval(timer);
    else onSample(now);
  }, READY_TICK_MS);
  return () => clearInterval(timer);
}
