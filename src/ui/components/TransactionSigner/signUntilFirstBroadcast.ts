import { QueueAbortError, QueueError } from './errors';
import { signTransactions } from './signTransactions';
import { getQueues } from './store';
import type { SignStep, SignTransactionsOptions } from './types';

export function signUntilFirstBroadcast(
  steps: SignStep[],
  options: Omit<SignTransactionsOptions, 'onEvent'>,
  { resolveWhenQueuedBehind }: { resolveWhenQueuedBehind: boolean },
): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (action: () => void) => {
      if (!settled) {
        settled = true;
        action();
      }
    };
    const { promise } = signTransactions(steps, {
      ...options,
      onEvent(event) {
        if ((event.type === 'step-pending' || event.type === 'step-order-placed') && event.index === 0)
          finish(resolve);
        else if (event.type === 'step-error' && event.index === 0)
          finish(() => reject(event.error));
        else if (event.type === 'queue-aborted' && event.index === 0)
          finish(() => reject(new QueueAbortError(0, [])));
      },
    });
    if (resolveWhenQueuedBehind && getQueues().length > 1) finish(resolve);
    promise.catch((error) =>
      finish(() => reject(error instanceof QueueError && error.failedAt === 0 ? error.cause : error)),
    );
  });
}
