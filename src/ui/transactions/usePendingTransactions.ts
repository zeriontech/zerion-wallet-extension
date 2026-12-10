import { getPendingTransactions } from 'src/modules/ethereum/transactions/model';
import { useStore } from 'src/shared/store/useStore';
import { localTransactionsStore } from './transactions-store';

export function usePendingTransactions() {
  return getPendingTransactions(useStore(localTransactionsStore));
}
