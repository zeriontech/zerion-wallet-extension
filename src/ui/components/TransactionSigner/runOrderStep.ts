import { ethers } from 'ethers';
import { HTTPError } from 'ky';
import { prepareTypedData, removeUnusedTypes } from 'src/modules/ethereum/message-signing/prepareTypedData';
import { prepareTypedDataForSigning } from 'src/modules/ethereum/message-signing/prepareTypedDataForSigning';
import type { ExecuteOrderPayload } from 'src/modules/zerion-api/requests/transaction-execute-order';
import { invariant } from 'src/shared/invariant';
import { isIntentQuote, type IntentMultichain } from 'src/shared/types/Quote';
import { findIntentTypedDataProblems } from 'src/ui/shared/forms/trading/intentTypedData';
import {
  IntentSignerMismatchError,
  IntentVerificationError,
  OrderPlacementError,
  QuoteExpiredError,
} from './errors';
import type { OrderStepParams, OrderStepResult, QueueEvent } from './types';

export type ExecuteOrderFailure = { status: number | null; body: string };
export interface RunOrderStepDeps {
  signIntent: (intent: IntentMultichain) => Promise<string>;
  executeOrder: (payload: ExecuteOrderPayload) => Promise<{ orderId: string }>;
  reportOrderPlaced: (report: {
    orderId: string;
    quoteId: string;
    address: string;
    context: Omit<OrderStepParams, 'expected'>;
  }) => Promise<unknown>;
  reportExecuteOrderFailure: (failure: ExecuteOrderFailure) => void;
  emit: (event: QueueEvent) => void;
  address: string;
  nowSeconds: () => number;
  signal: AbortSignal;
}
function abortIfNeeded(signal: AbortSignal) {
  if (signal.aborted) throw new DOMException('Order step aborted', 'AbortError');
}
function withoutExpected({ expected: _expected, ...context }: OrderStepParams) {
  return context;
}
function validate(params: OrderStepParams, nowSeconds: number) {
  const documents = [params.quote.intentApprove?.evm, params.quote.intentSwap?.evm].filter(
    (item): item is NonNullable<typeof item> => item != null,
  );
  if (!documents.length) return;
  if (!params.expected)
    throw new IntentVerificationError(['No expected signing parameters to validate the typed data against']);
  const problems = documents.flatMap((document) =>
    findIntentTypedDataProblems(document, { ...params.expected!, nowSeconds }),
  );
  if (!problems.length) return;
  if (problems.every(({ expired }) => expired)) throw new QuoteExpiredError();
  throw new IntentVerificationError(problems.map(({ message }) => message));
}
async function verifiedSign(intent: IntentMultichain, deps: RunOrderStepDeps) {
  const signature = await deps.signIntent(intent);
  if (intent.evm) {
    let recovered: string | null = null;
    try {
      const data = prepareTypedData(prepareTypedDataForSigning(intent.evm));
      recovered = ethers.verifyTypedData(
        data.domain,
        removeUnusedTypes(data.types, data.primaryType),
        data.message,
        signature,
      );
    } catch {}
    if (recovered?.toLowerCase() !== deps.address.toLowerCase())
      throw new IntentSignerMismatchError(deps.address, recovered);
  }
  return signature;
}
async function execute(payload: ExecuteOrderPayload, deps: RunOrderStepDeps) {
  try {
    const { orderId } = await deps.executeOrder(payload);
    invariant(orderId, 'execute-order returned no orderId');
    return orderId;
  } catch (error) {
    const failure: ExecuteOrderFailure = error instanceof HTTPError
      ? { status: error.response.status, body: await error.response.text().catch(() => '') }
      : { status: null, body: error instanceof Error ? `${error.name}: ${error.message}` : '' };
    deps.reportExecuteOrderFailure(failure);
    if (failure.status === 400) throw new QuoteExpiredError();
    throw new OrderPlacementError(failure.status);
  }
}
export async function runOrderStep({
  params,
  index,
  deps,
}: {
  params: OrderStepParams;
  index: number;
  deps: RunOrderStepDeps;
}): Promise<OrderStepResult> {
  const { quote } = params;
  invariant(isIntentQuote(quote), 'Order step requires an intent quote');
  validate(params, deps.nowSeconds());
  deps.emit({ type: 'step-signing', index });
  const signatureApprove = quote.intentApprove?.evm
    ? await verifiedSign(quote.intentApprove, deps)
    : undefined;
  abortIfNeeded(deps.signal);
  const signatureSwap = await verifiedSign(quote.intentSwap, deps);
  abortIfNeeded(deps.signal);
  const orderId = await execute(
    { quoteId: quote.quoteId, signatureSwap, ...(signatureApprove && { signatureApprove }) },
    deps,
  );
  const context = withoutExpected(params);
  deps.reportOrderPlaced({ orderId, quoteId: quote.quoteId, address: deps.address, context }).catch(
    (error) => console.error('runOrderStep: uiReportOrderPlaced failed', error),
  );
  deps.emit({ type: 'step-order-placed', index, orderId });
  return { order: { orderId } };
}
