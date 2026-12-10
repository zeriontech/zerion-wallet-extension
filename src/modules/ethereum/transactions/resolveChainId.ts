import { invariant } from '../../../shared/invariant';
import { normalizeChainId } from '../../../shared/normalizeChainId';
import type { IncomingTransaction } from '../types/IncomingTransaction';
export function resolveChainId(transaction: IncomingTransaction) { invariant(transaction.chainId, 'Transaction object must have a chainId property'); return normalizeChainId(transaction.chainId); }
