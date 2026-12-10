import { produce } from 'immer';
import { PersistentStore } from 'src/modules/persistent-store';
import { createSerialQueue } from 'src/shared/createSerialQueue';
import type { Credentials } from '../account/Credentials';
import type { WalletRecord } from './model/types';
import { WalletRecordModel } from './WalletRecord';

type WalletStoreState = Record<string, string | undefined>;

export class WalletStore extends PersistentStore<WalletStoreState> {
  static key = 'wallet';
  static backupKey = 'wallet-backup';
  private cached: WalletRecord | null = null;
  private serialize = createSerialQueue();

  constructor(initialState: WalletStoreState, key = WalletStore.key) { super(initialState, key); }

  async check(id: string, key: string) {
    const value = this.getState()[id];
    if (!value) throw new Error(`Cannot read: record for ${id} not found`);
    return WalletRecordModel.decryptRecord(key, value);
  }

  async read(id: string, credentials: Credentials) {
    const value = this.getState()[id];
    if (!value) return null;
    this.cached = await WalletRecordModel.decryptAndRestoreRecord(value, credentials);
    return this.cached;
  }

  save(id: string, key: string, record: WalletRecord): Promise<void> {
    return this.serialize(async () => {
      if (record === this.cached) return;
      const encrypted = await WalletRecordModel.encryptRecord(key, record);
      this.setState((state) => produce(state, (draft) => { draft[id] = encrypted; }));
      this.cached = record;
    });
  }

  deleteMany(keys: string[]) {
    this.setState((state) => produce(state, (draft) => {
      for (const key of keys) delete draft[key];
    }));
    this.cached = null;
  }
}

export function peakSavedWalletState(key = WalletStore.key) {
  return WalletStore.readSavedState<WalletStoreState>(key);
}
