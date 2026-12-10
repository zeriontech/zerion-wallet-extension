import { useMemo } from 'react';
import type { AddressParams } from 'src/defi-sdk.types';
import { useStore } from 'src/shared/store/useStore';
import { filterAddressTransactions } from './filterAddressTransactions';
import { localTransactionsStore } from './transactions-store';

export function useLocalAddressTransactions(addressParams: AddressParams) {
  const transactions = useStore(localTransactionsStore);
  return useMemo(() => {
    const matching = filterAddressTransactions(addressParams, transactions);
    const replaced = new Set(
      matching.flatMap((item) =>
        item.relatedTransactionHash ? [item.relatedTransactionHash] : [],
      ),
    );
    return matching.filter((item) => !item.hash || !replaced.has(item.hash));
  }, [addressParams, transactions]);
}
