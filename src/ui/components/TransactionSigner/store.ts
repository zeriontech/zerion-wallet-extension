import { nanoid } from 'nanoid';
import type {
  QueueEvent,
  QueueRunStatus,
  QueueStatus,
  SignStep,
  SignTransactionsOptions,
  StepResult,
} from './types';

export interface QueueRecord {
  queueId: string;
  steps: SignStep[];
  options: SignTransactionsOptions;
  run: QueueRunStatus;
  abortController: AbortController;
  cancel: () => void;
  resolve: (results: StepResult[]) => void;
  reject: (error: Error) => void;
  enqueuedAt: number;
}

const queues: QueueRecord[] = [];
const changes = new Set<() => void>();
const events = new Set<(queueId: string, event: QueueEvent) => void>();
const publishChange = () => changes.forEach((listener) => listener());

export const getQueues = (): readonly QueueRecord[] => queues;
export const getQueue = (queueId: string) => queues.find((queue) => queue.queueId === queueId);
export function getQueueStatus(queueId: string): QueueStatus | null {
  const queue = getQueue(queueId);
  return queue ? { queueId, totalSteps: queue.steps.length, run: queue.run } : null;
}

export function appendQueue(steps: SignStep[], options: SignTransactionsOptions) {
  const queueId = nanoid();
  const abortController = new AbortController();
  let resolve!: (results: StepResult[]) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<StepResult[]>((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  const abort = () => abortController.abort();
  if (options.signal?.aborted) abort();
  else options.signal?.addEventListener('abort', abort, { once: true });
  queues.push({
    queueId,
    steps,
    options,
    run: { state: 'pending' },
    abortController,
    cancel: abort,
    resolve,
    reject,
    enqueuedAt: Date.now(),
  });
  publishChange();
  return { queueId, promise };
}
export function cancelQueue(queueId: string) {
  getQueue(queueId)?.cancel();
}
export function updateQueueRun(queueId: string, run: QueueRunStatus) {
  const queue = getQueue(queueId);
  if (queue) {
    queue.run = run;
    publishChange();
  }
}
export function emitQueueEvent(queueId: string, event: QueueEvent) {
  const queue = getQueue(queueId);
  if (!queue) return;
  try {
    queue.options.onEvent?.(event);
  } catch {}
  events.forEach((listener) => listener(queueId, event));
}
export function removeQueue(queueId: string) {
  const index = queues.findIndex((queue) => queue.queueId === queueId);
  if (index >= 0) {
    queues.splice(index, 1);
    publishChange();
  }
}
function subscribe<T>(set: Set<T>, listener: T) {
  set.add(listener);
  return () => set.delete(listener);
}
export const subscribeChange = (listener: () => void): (() => void) =>
  subscribe(changes, listener);
export const subscribeQueueEvent = (
  listener: (queueId: string, event: QueueEvent) => void,
): (() => void) => subscribe(events, listener);

let mounted = false;
export function claimSingletonMount() {
  if (mounted) throw new Error('TransactionSigner is already mounted. It must be rendered exactly once.');
  mounted = true;
  return () => {
    mounted = false;
  };
}
