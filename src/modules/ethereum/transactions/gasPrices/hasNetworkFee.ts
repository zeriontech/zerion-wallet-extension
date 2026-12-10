import type { IncomingTransaction } from '../../types/IncomingTransaction';
const filled = (value: unknown) => value != null && value !== '';
export const hasNetworkFee = (tx: Partial<IncomingTransaction>) => filled(tx.gasPrice) || (filled(tx.maxFeePerGas) && filled(tx.maxPriorityFeePerGas));
