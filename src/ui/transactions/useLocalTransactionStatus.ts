import { useMemo } from 'react';
import { getTransactionObjectStatus } from 'src/modules/ethereum/transactions/getTransactionObjectStatus';
import type { ActionStatus } from 'src/modules/zerion-api/requests/wallet-get-actions';
import { useStore } from 'src/shared/store/useStore';
import { localTransactionsStore } from './transactions-store';

const findTransaction = (hash: string, transactions = localTransactionsStore.getState()) =>
  transactions.find((item) => item.hash === hash || item.signature === hash);

export function useTransactionStatus(hash: string | null) {
  const transactions = useStore(localTransactionsStore);
  return useMemo(() => {
    if (!hash) return null;
    const item = findTransaction(hash, transactions);
    return item ? getTransactionObjectStatus(item) : null;
  }, [hash, transactions]);
}

export function waitForTransactionResolve(hash: string | null): Promise<ActionStatus> {
  if (!hash) return Promise.reject(new Error('Hash is required to wait for transaction resolve'));
  return new Promise((resolve) => {
    const unsubscribe = localTransactionsStore.on('change', (transactions) => {
      const item = findTransaction(hash, transactions);
      if (!item) return;
      const status = getTransactionObjectStatus(item);
      if (status === 'pending') return;
      resolve(status);
      unsubscribe();
    });
  });
}
