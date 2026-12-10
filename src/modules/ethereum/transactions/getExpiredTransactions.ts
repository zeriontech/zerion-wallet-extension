import { normalizeChainId } from '../../../shared/normalizeChainId';
import type { StoredTransactions, TransactionObject } from './types';
export const LOCAL_TRANSACTION_TTL_MS = 86_400_000;
export type TransactionNetworkKey = string;
export const getTransactionNetworkKey = (item: TransactionObject) => item.hash ? normalizeChainId(item.transaction.chainId) : 'solana';
export const isExpiredTransaction = (item: TransactionObject, now: number) => now - item.timestamp > LOCAL_TRANSACTION_TTL_MS;
export function getExpiredTransactions(items: StoredTransactions, { now, networksWithHistory }: { now: number; networksWithHistory: Set<TransactionNetworkKey> }) { return items.filter((item) => isExpiredTransaction(item, now) && networksWithHistory.has(getTransactionNetworkKey(item))); }
