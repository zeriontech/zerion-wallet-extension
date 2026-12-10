import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { Upgrades } from 'src/shared/type-utils/versions';
import type {
  WalletRecord, WalletRecordVersion1, WalletRecordVersion2, WalletRecordVersion3,
  WalletRecordVersion4, WalletRecordVersion5,
} from './types';

type Entry = WalletRecordVersion1 | WalletRecordVersion2 | WalletRecordVersion3 |
  WalletRecordVersion4 | WalletRecordVersion5 | WalletRecord;

export const walletRecordUpgrades: Upgrades<Entry> = {
  2: (old) => ({
    ...old,
    version: 2,
    preferences: {},
    permissions: Object.fromEntries(Object.entries(old.permissions).map(([origin, addresses]) => [
      origin,
      { addresses: typeof addresses === 'string' ? [addresses] : addresses },
    ])),
  }),
  3: (old) => ({
    version: 3,
    walletManager: old.walletManager,
    transactions: old.transactions,
    permissions: old.permissions,
    publicPreferences: old.preferences,
  }),
  4: (old) => ({ ...old, version: 4, feed: {} }),
  5: (old) => ({
    ...old,
    version: 5,
    permissions: Object.fromEntries(Object.entries(old.permissions).map(([origin, permission]) => [
      origin,
      { ...permission, addresses: permission.addresses.map(normalizeAddress) },
    ])),
  }),
  6: (old) => ({ ...old, version: 6, activityRecord: {} }),
};
