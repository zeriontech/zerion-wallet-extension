import { isReadonlyContainer } from 'src/shared/types/validators';
import { getWalletGroupByAddress } from 'src/ui/shared/requests/getWalletGroupByAddress';
import { ReadonlyWalletError } from './errors';
import { appendQueue } from './store';
import type { SignStep, SignTransactionsOptions, StepResult } from './types';
export interface SignTransactionsResult { queueId: string; promise: Promise<StepResult[]> }
export function signTransactions(
  steps: SignStep[],
  options: SignTransactionsOptions,
): SignTransactionsResult {
  return steps.length ? appendQueue(steps, options) : { queueId: '', promise: Promise.resolve([]) };
}
export async function isReadonlyWallet(address: string): Promise<boolean> {
  const group = await getWalletGroupByAddress(address);
  return group ? isReadonlyContainer(group.walletContainer) : false;
}
export { ReadonlyWalletError };
