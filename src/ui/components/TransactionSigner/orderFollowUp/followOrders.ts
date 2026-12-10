import { isDeviceAccount } from 'src/shared/types/validators';
import { preferenceStore } from 'src/ui/features/appearance';
import { walletPort } from 'src/ui/shared/channels';
import { getQueue, subscribeQueueEvent } from '../store';
import type { SignStep } from '../types';
import {
  INTENT_STATUS_WAIT_MS,
  followSubmittedOrder,
  getFillExplorerUrl,
  type OrderExplorer,
  type OrderOutcome,
} from './followSubmittedOrder';
import {
  beginFollowUp,
  cancelAllFollowUps,
  cancelFollowUp,
  endFollowUp,
  setFollowUpOutcome,
} from './followUpStore';
import {
  defaultGetOrderStatus,
  pollOrderStatus,
  readOrderNextStep,
  type OrderStatusData,
  type PollOrderStatusDeps,
} from './waitForOrderStatus';

export interface OrderFollowUpDeps {
  getOrderStatus: PollOrderStatusDeps['getOrderStatus'];
  getReportedSwapOrderId: (swapHash: string) => Promise<string | null>;
  getCurrency: () => string;
}
type FollowParams = {
  explorer: OrderExplorer;
  currency: string;
  signal: AbortSignal;
  onOutcome: (outcome: OrderOutcome) => void;
};
const defaults: OrderFollowUpDeps = {
  getOrderStatus: defaultGetOrderStatus,
  getReportedSwapOrderId: (swapHash) =>
    walletPort.request('uiGetReportedSwapOrderId', { swapHash }),
  getCurrency: () => preferenceStore.getState().currency,
};
function followLive(
  orderId: string,
  swapHash: string | null,
  params: FollowParams,
  deps: OrderFollowUpDeps,
) {
  params.onOutcome({ kind: 'submitted' });
  return followSubmittedOrder(
    { orderId, swapHash, ...params },
    {
      pollOrderStatus: (id, decide, options) =>
        pollOrderStatus(id, decide, { ...options, getOrderStatus: deps.getOrderStatus }),
    },
  );
}
function intentDecision(data: OrderStatusData, explorer: OrderExplorer): OrderOutcome | null {
  const next = readOrderNextStep(data.status, data.actions);
  if (next === 'unsigned') return { kind: 'complete' };
  if (data.status === 'failed' || data.status === 'rejected')
    return { kind: 'failed', status: data.status };
  if (data.status !== 'successful') return null;
  const fill = data.fills.at(-1);
  return {
    kind: 'success',
    hash: fill?.hash ?? null,
    explorerUrl: fill ? getFillExplorerUrl(explorer, fill) : null,
  };
}
export async function followIntentOrder(
  orderId: string,
  params: FollowParams,
  deps: OrderFollowUpDeps = defaults,
): Promise<void> {
  const result = await pollOrderStatus(orderId, (data) => intentDecision(data, params.explorer), {
    getOrderStatus: deps.getOrderStatus,
    signal: params.signal,
    currency: params.currency,
    timeoutMs: INTENT_STATUS_WAIT_MS,
  });
  if (result.kind === 'aborted' || params.signal.aborted) return;
  if (result.kind === 'unknown-order') params.onOutcome({ kind: 'failed', status: 'failed' });
  else if (result.kind === 'decided') params.onOutcome(result.decision);
  else await followLive(orderId, null, params, deps);
}
export async function followWalletSentSwap(
  swapHash: string,
  params: FollowParams,
  deps: OrderFollowUpDeps = defaults,
): Promise<void> {
  let order: { orderId: string; data: OrderStatusData } | null = null;
  try {
    const orderId = await deps.getReportedSwapOrderId(swapHash);
    if (orderId) order = { orderId, ...(await deps.getOrderStatus({ orderId, currency: params.currency })) };
  } catch {}
  if (params.signal.aborted) return;
  const next = order && readOrderNextStep(order.data.status, order.data.actions);
  if (order && next === 'pending') await followLive(order.orderId, swapHash, params, deps);
  else
    params.onOutcome(
      next === 'unsigned'
        ? { kind: 'complete' }
        : { kind: 'success', hash: null, explorerUrl: null },
    );
}
export type FollowedStepKind = 'intent' | 'wallet-sent-swap';
export function getFollowedStepKind(step: SignStep | undefined): FollowedStepKind | null {
  if (step?.kind === 'order') return 'intent';
  return step?.kind === 'send' && step.params.orderReport?.role === 'swap'
    ? 'wallet-sent-swap'
    : null;
}
function explorerFor(step: SignStep): OrderExplorer {
  return {
    providerTemplate: step.params.quote?.contractMetadata.explorer?.txUrl ?? null,
    inputChainTemplate: step.toaster?.explorerUrlTemplate ?? null,
  };
}
export function startOrderFollowUps(deps: OrderFollowUpDeps = defaults): () => void {
  const sent = new Map<string, { swapHash: string; signal: AbortSignal }>();
  const run = (
    queueId: string,
    step: SignStep,
    signal: AbortSignal,
    task: (params: FollowParams) => Promise<void>,
  ) => {
    void task({
      explorer: explorerFor(step),
      currency: deps.getCurrency(),
      signal,
      onOutcome: (outcome) => setFollowUpOutcome(queueId, signal, outcome),
    }).finally(() => endFollowUp(queueId, signal));
  };
  const unsubscribe = subscribeQueueEvent((queueId, event) => {
    const queue = getQueue(queueId);
    if (!queue || isDeviceAccount(queue.options.wallet)) return;
    if (event.type === 'step-error' || event.type === 'queue-aborted') {
      if (sent.delete(queueId)) cancelFollowUp(queueId);
      return;
    }
    if (!('index' in event)) return;
    const step = queue.steps[event.index];
    const kind = getFollowedStepKind(step);
    if (kind === 'intent' && event.type === 'step-order-placed') {
      const signal = beginFollowUp(queueId);
      run(queueId, step, signal, (params) => followIntentOrder(event.orderId, params, deps));
    } else if (kind === 'wallet-sent-swap' && event.type === 'step-pending') {
      const signal = beginFollowUp(queueId);
      sent.set(queueId, { swapHash: event.txHash, signal });
    } else if (kind === 'wallet-sent-swap' && event.type === 'step-success') {
      const pending = sent.get(queueId);
      sent.delete(queueId);
      if (pending)
        run(queueId, step, pending.signal, (params) =>
          followWalletSentSwap(pending.swapHash, params, deps),
        );
    }
  });
  return () => {
    unsubscribe();
    sent.clear();
    cancelAllFollowUps();
  };
}
