import { PersistentStore } from '../../modules/persistent-store';
import type { StoredTransactions, TransactionObject } from '../../modules/ethereum/transactions/types';
import { getPendingTransactions } from '../../modules/ethereum/transactions/model';
import { SwapHashReporter } from './SwapHashReporter';
import { createSeedTransactions, DEV_SEED_INITIATOR } from './devSeedLocalTransactions';
export const swapHashReporter = new SwapHashReporter(async (payload) => (await import('../../modules/zerion-api/zerion-api.background')).ZerionAPI.transactionExecuteOrder(payload));
export class TransactionService {
  private store = new PersistentStore<StoredTransactions>([], 'transactions');
  getTransactionsStore() { return this.store; }
  async registerTransaction(transaction: TransactionObject) { this.store.setState((items) => [...items.filter((item) => (item.hash || item.signature) !== (transaction.hash || transaction.signature)), transaction]); return transaction; }
  async removeTransaction(hash: string) { this.store.setState((items) => items.filter((item) => item.hash !== hash && item.signature !== hash)); }
  async initialize(_options: unknown) { await this.store.ready(); }
  addListeners() { return swapHashReporter.addListeners(); }
  async clearPendingTransactions() { await this.store.ready(); this.store.setState((items) => items.filter((item) => !getPendingTransactions(items).includes(item))); }
  async devSeedLocalTransactions(params: { address: string; count: number }) { await this.store.ready(); this.store.setState((items) => [...items, ...createSeedTransactions(params)]); }
  async devClearSeededLocalTransactions() { await this.store.ready(); this.store.setState((items) => items.filter(({ initiator }) => initiator !== DEV_SEED_INITIATOR)); }
}
export const transactionService = new TransactionService();
