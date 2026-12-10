import { normalizeChainId } from '../../../shared/normalizeChainId';
import type { IncomingTransaction } from '../types/IncomingTransaction';
export const normalizeTransactionChainId = (transaction: IncomingTransaction) => transaction.chainId ? normalizeChainId(transaction.chainId) : null;
