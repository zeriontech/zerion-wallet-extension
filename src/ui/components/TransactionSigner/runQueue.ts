import { deniedByUser, parseLedgerError } from '@zeriontech/hardware-wallet-connection';
import { getError } from 'src/shared/errors/getErrorBase';
import { isDeviceAccount } from 'src/shared/types/validators';
import { getAddressType } from 'src/shared/wallet/classifiers';
import { postLedgerSignParams } from 'src/ui/hardware-wallet/useLedgerIframeController';
import { QueueAbortError, QueueError, ReadonlyWalletError } from './errors';
import { isReadonlyWallet } from './signTransactions';
import { emitQueueEvent, removeQueue, updateQueueRun, type QueueRecord } from './store';
import type { SignStep, StepResult } from './types';

export type RunStep = (args: { queue: QueueRecord; step: SignStep; index: number }) => Promise<StepResult>;
export function isAbortLikeError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === 'AbortError') return true;
  try {
    return deniedByUser(parseLedgerError(error));
  } catch {
    return false;
  }
}
export async function runQueue(queue: QueueRecord, runStep: RunStep): Promise<void> {
  const { queueId, steps, options, abortController } = queue;
  const completed: StepResult[] = [];
  if (isDeviceAccount(options.wallet))
    postLedgerSignParams({ ecosystem: getAddressType(options.wallet.address) });
  try {
    if (await isReadonlyWallet(options.wallet.address)) {
      queue.reject(new ReadonlyWalletError(options.wallet.address));
      removeQueue(queueId);
      return;
    }
  } catch (error) {
    queue.reject(error instanceof Error ? error : new Error(String(error)));
    removeQueue(queueId);
    return;
  }
  const abort = (index: number, update = true) => {
    if (update) updateQueueRun(queueId, { state: 'aborted', abortedAt: index });
    emitQueueEvent(queueId, { type: 'queue-aborted', reason: 'user-dismissed', index });
    queue.reject(new QueueAbortError(index, completed));
    removeQueue(queueId);
  };
  if (abortController.signal.aborted) {
    abort(0, false);
    return;
  }
  for (let index = 0; index < steps.length; index++) {
    if (abortController.signal.aborted) {
      abort(index);
      return;
    }
    updateQueueRun(queueId, { state: 'running', currentStep: index });
    emitQueueEvent(queueId, { type: 'step-start', index });
    try {
      const result = await runStep({ queue, step: steps[index], index });
      completed.push(result);
      emitQueueEvent(queueId, { type: 'step-success', index, result });
    } catch (value) {
      const error = getError(value);
      if (abortController.signal.aborted || isAbortLikeError(error)) {
        abort(index);
        return;
      }
      updateQueueRun(queueId, { state: 'error', failedAt: index, error });
      emitQueueEvent(queueId, { type: 'step-error', index, error });
      queue.reject(new QueueError(index, completed, error));
      removeQueue(queueId);
      return;
    }
  }
  updateQueueRun(queueId, { state: 'done', results: completed });
  emitQueueEvent(queueId, { type: 'queue-done', results: completed });
  queue.resolve(completed);
  removeQueue(queueId);
}
