import { Store } from 'src/shared/store/store';

export const SIGN_LOCK_TIMEOUT_MS = 120_000;
export type SignLockKind = 'sign' | 'dismiss';
export type SignLockHolder = { pendingActionId: string; kind: SignLockKind };

export class SignLockBusyError extends Error {
  name = 'SignLockBusyError';
  constructor() { super('Another transaction is being signed or dismissed'); }
}
export class SignLockCancelledError extends Error {
  name = 'SignLockCancelledError';
  constructor() { super('Cancelled'); }
}
export class SignLockTimeoutError extends Error {
  name = 'SignLockTimeoutError';
  constructor() { super(`No answer within ${SIGN_LOCK_TIMEOUT_MS / 1000} seconds, please try again`); }
}
export interface SignLockHold { signal: AbortSignal; release(): void }
export interface SignLock { store: Store<SignLockHolder | null>; acquire(holder: SignLockHolder): SignLockHold | null; cancel(): void }

export function createSignLock(): SignLock {
  const store = new Store<SignLockHolder | null>(null);
  let active: { key: symbol; abort: AbortController; timer: ReturnType<typeof setTimeout> } | null = null;
  const finish = (key: symbol, error?: Error) => {
    if (active?.key !== key) return;
    const { abort, timer } = active;
    active = null;
    clearTimeout(timer);
    store.setState(null);
    if (error) abort.abort(error);
  };
  return {
    store,
    acquire(holder) {
      if (active) return null;
      const key = Symbol();
      const abort = new AbortController();
      const timer = setTimeout(() => finish(key, new SignLockTimeoutError()), SIGN_LOCK_TIMEOUT_MS);
      active = { key, abort, timer };
      store.setState(holder);
      return { signal: abort.signal, release: () => finish(key) };
    },
    cancel() { if (active) finish(active.key, new SignLockCancelledError()); },
  };
}

export const signLock = createSignLock();

export function untilAborted<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise((resolve, reject) => {
    const aborted = () => reject(signal.reason);
    signal.addEventListener('abort', aborted, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', aborted));
  });
}
