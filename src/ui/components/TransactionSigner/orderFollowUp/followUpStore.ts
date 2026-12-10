import type { OrderOutcome } from './followSubmittedOrder';

type Record = { outcome: OrderOutcome | null; controller: AbortController; active: boolean };
const records = new Map<string, Record>();
const listeners = new Set<(queueId: string, outcome: OrderOutcome | null) => void>();
const publish = (queueId: string, outcome: OrderOutcome | null) =>
  listeners.forEach((listener) => listener(queueId, outcome));

export function beginFollowUp(queueId: string): AbortSignal {
  records.get(queueId)?.controller.abort();
  const controller = new AbortController();
  records.set(queueId, { outcome: null, controller, active: true });
  publish(queueId, null);
  return controller.signal;
}
export function setFollowUpOutcome(queueId: string, signal: AbortSignal, outcome: OrderOutcome) {
  const record = records.get(queueId);
  if (record?.controller.signal === signal && !signal.aborted) {
    record.outcome = outcome;
    publish(queueId, outcome);
  }
}
export function endFollowUp(queueId: string, signal: AbortSignal) {
  const record = records.get(queueId);
  if (record?.controller.signal === signal) record.active = false;
}
export const getFollowUpOutcome = (queueId: string) => records.get(queueId)?.outcome ?? null;
export const hasFollowUp = (queueId: string) => records.has(queueId);
export const isFollowUpActive = (queueId: string) => records.get(queueId)?.active ?? false;
export function cancelFollowUp(queueId: string) {
  records.get(queueId)?.controller.abort();
  records.delete(queueId);
}
export function cancelAllFollowUps() {
  [...records.keys()].forEach(cancelFollowUp);
}
export function subscribeFollowUp(listener: (queueId: string, outcome: OrderOutcome | null) => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
