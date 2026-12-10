import type { StoredTransactions, TransactionObject } from './types';
import { getTransactionObjectStatus } from './getTransactionObjectStatus';
export const dataToModel = (transactions: StoredTransactions) => transactions.slice().sort((a,b) => (b.timestamp ?? Infinity) - (a.timestamp ?? Infinity));
export const isPendingTransaction = (item: TransactionObject) => getTransactionObjectStatus(item) === 'pending';
export const getPendingTransactions = (transactions: StoredTransactions) => transactions.filter(isPendingTransaction);
