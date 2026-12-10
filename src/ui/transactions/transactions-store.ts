import browser from 'webextension-polyfill';
import { BrowserStorage } from 'src/background/webapis/storage';
import { dataToModel } from 'src/modules/ethereum/transactions/model';
import type { StoredTransactions } from 'src/modules/ethereum/transactions/types';
import { Store } from 'src/shared/store/store';

export const localTransactionsStore = new Store<StoredTransactions>([]);

async function initialize() {
  const transactions = await BrowserStorage.get<StoredTransactions>('transactions');
  if (transactions) localTransactionsStore.setState(dataToModel(transactions));
  browser.storage.onChanged.addListener((changes) => {
    if (!('transactions' in changes)) return;
    const updated = changes.transactions.newValue as StoredTransactions | undefined;
    localTransactionsStore.setState(dataToModel(updated ?? []));
  });
}

void initialize();
Object.assign(window, { localTransactionsStore });
