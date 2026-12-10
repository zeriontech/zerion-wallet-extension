import type { OrderFill } from 'src/modules/zerion-api/requests/transaction-get-order-status';
import {
  pollOrderStatus as pollDefault,
  type OrderStatusData,
} from './waitForOrderStatus';

export const SUBMITTED_FOLLOW_UP_TIMEOUT_MS = 600_000;
export const INTENT_STATUS_WAIT_MS = 5000;
export function submittedFollowUpIntervalMs(elapsedMs: number): number {
  if (elapsedMs < 30_000) return 3000;
  if (elapsedMs < 120_000) return 5000;
  if (elapsedMs < 300_000) return 10_000;
  return 30_000;
}
export type SubmittedOrderDecision =
  | { kind: 'unsigned' }
  | { kind: 'failed'; status: 'failed' | 'rejected' }
  | { kind: 'done' };
export function decideSubmittedOrder({
  status,
  actions,
}: Pick<OrderStatusData, 'status' | 'actions'>): SubmittedOrderDecision | null {
  if (status === 'failed' || status === 'rejected') return { kind: 'failed', status };
  const list = Array.isArray(actions) ? actions : [];
  if (list.some(({ state }) => state === 'unsigned')) return { kind: 'unsigned' };
  if (status === 'successful' || (list.length > 0 && list.every(({ state }) => state === 'mined')))
    return { kind: 'done' };
  return null;
}
export interface OrderExplorer {
  providerTemplate: string | null;
  inputChainTemplate: string | null;
}
export type OrderOutcome =
  | { kind: 'submitted' | 'complete' }
  | { kind: 'failed'; status: 'failed' | 'rejected' }
  | { kind: 'success'; hash: string | null; explorerUrl: string | null };
export function getFillExplorerUrl(explorer: OrderExplorer, fill: OrderFill): string | null {
  const template = explorer.providerTemplate || explorer.inputChainTemplate;
  return template?.replace('{HASH}', fill.hash) ?? null;
}
export function getDoneExplorerUrl(
  { actions, fills }: Pick<OrderStatusData, 'actions' | 'fills'>,
  swapHash: string | null,
  explorer: OrderExplorer,
): string | null {
  const first = Array.isArray(actions) ? actions[0] : undefined;
  const sourceHash = swapHash ?? first?.acts.find(({ transaction }) => transaction?.hash)?.transaction?.hash;
  if (sourceHash && explorer.providerTemplate)
    return explorer.providerTemplate.replace('{HASH}', sourceHash);
  const lastAction = Array.isArray(actions) ? actions.at(-1) : undefined;
  const actionUrl = lastAction?.acts
    .map(({ transaction }) => transaction?.explorerUrl)
    .filter(Boolean)
    .at(-1);
  if (actionUrl) return actionUrl;
  const fill = fills.at(-1);
  return fill ? getFillExplorerUrl(explorer, fill) : null;
}
export interface FollowSubmittedOrderParams {
  orderId: string;
  swapHash: string | null;
  explorer: OrderExplorer;
  currency: string;
  signal: AbortSignal;
  onOutcome: (outcome: OrderOutcome) => void;
}
export interface FollowSubmittedOrderDeps {
  pollOrderStatus: typeof pollDefault<{
    decision: SubmittedOrderDecision;
    data: OrderStatusData;
  }>;
  logError: (message: string, details: Record<string, unknown>) => void;
}
export async function followSubmittedOrder(
  params: FollowSubmittedOrderParams,
  overrides: Partial<FollowSubmittedOrderDeps> = {},
): Promise<void> {
  const poll = overrides.pollOrderStatus ?? pollDefault;
  const log = overrides.logError ?? ((message, details) => console.error(message, details));
  try {
    const result = await poll(
      params.orderId,
      (data) => {
        const decision = decideSubmittedOrder(data);
        return decision ? { decision, data } : null;
      },
      {
        signal: params.signal,
        currency: params.currency,
        timeoutMs: SUBMITTED_FOLLOW_UP_TIMEOUT_MS,
        intervalMs: submittedFollowUpIntervalMs,
      },
    );
    if (result.kind !== 'decided' || params.signal.aborted) return;
    const { decision, data } = result.decision;
    if (decision.kind === 'unsigned') params.onOutcome({ kind: 'complete' });
    else if (decision.kind === 'failed') params.onOutcome(decision);
    else {
      const fill = params.swapHash ? undefined : data.fills.at(-1);
      params.onOutcome({
        kind: 'success',
        hash: fill?.hash ?? null,
        explorerUrl: fill
          ? getFillExplorerUrl(params.explorer, fill)
          : getDoneExplorerUrl(data, params.swapHash, params.explorer),
      });
    }
  } catch (error) {
    log('Following a submitted order failed', {
      orderId: params.orderId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
