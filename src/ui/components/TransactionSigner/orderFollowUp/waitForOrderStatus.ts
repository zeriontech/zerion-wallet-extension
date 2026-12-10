import { HTTPError } from 'ky';
import type {
  OrderActionWire,
  OrderStatus,
  Params,
  Response,
} from 'src/modules/zerion-api/requests/transaction-get-order-status';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';

export type OrderStatusData = Response['data'];
export type OrderNextStep = 'unsigned' | 'pending';
export function readOrderNextStep(
  status: OrderStatus,
  actions: OrderActionWire[] | null | undefined,
): OrderNextStep | null {
  if (!Array.isArray(actions) || status === 'failed' || status === 'rejected') return null;
  if (actions.some(({ state }) => state === 'unsigned')) return 'unsigned';
  return status === 'pending' && actions.some(({ state }) => state === 'pending')
    ? 'pending'
    : null;
}

export function defaultGetOrderStatus(params: Required<Params>) {
  return ZerionAPI.transactionGetOrderStatus(params);
}
export interface PollOrderStatusDeps {
  getOrderStatus: (params: Required<Params>) => Promise<Response>;
  sleep: (ms: number) => Promise<void>;
  now: () => number;
  timeoutMs: number;
  signal: AbortSignal;
  currency: string;
  intervalMs: (elapsedMs: number) => number;
}
export type PollOrderStatusResult<T> =
  | { kind: 'decided'; decision: T }
  | { kind: 'unknown-order' | 'timeout' | 'aborted' };

function delay(ms: number, sleep: (ms: number) => Promise<void>, signal?: AbortSignal) {
  if (!signal) return sleep(ms);
  if (signal.aborted) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const done = () => {
      signal.removeEventListener('abort', done);
      resolve();
    };
    signal.addEventListener('abort', done);
    sleep(ms).then(done, done);
  });
}
export async function pollOrderStatus<T>(
  orderId: string,
  decide: (data: OrderStatusData) => T | null,
  deps: Pick<PollOrderStatusDeps, 'currency'> & Partial<PollOrderStatusDeps>,
): Promise<PollOrderStatusResult<T>> {
  const {
    getOrderStatus = defaultGetOrderStatus,
    sleep = (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
    now = Date.now,
    timeoutMs = 300_000,
    signal,
    currency,
    intervalMs = (elapsed) => (elapsed < 120_000 ? 3000 : 15_000),
  } = deps;
  const started = now();
  let misses = 0;
  for (;;) {
    if (signal?.aborted) return { kind: 'aborted' };
    try {
      const { data } = await getOrderStatus({ orderId, currency });
      misses = 0;
      const decision = decide(data);
      if (decision !== null) return { kind: 'decided', decision };
    } catch (error) {
      const clientError =
        error instanceof HTTPError && error.response.status >= 400 && error.response.status < 500;
      if (clientError && ++misses >= 5) return { kind: 'unknown-order' };
    }
    const elapsed = now() - started;
    if (elapsed >= timeoutMs) return { kind: 'timeout' };
    await delay(Math.min(intervalMs(elapsed), timeoutMs - elapsed), sleep, signal);
  }
}
