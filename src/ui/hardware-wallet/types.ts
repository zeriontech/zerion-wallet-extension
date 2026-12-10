import type { connectDevice, signTransaction } from '@zeriontech/hardware-wallet-connection';
import type { Device, DeviceAccount } from 'src/shared/types/Device';
import { isObj } from 'src/shared/isObj';

export type DeviceConnection = Awaited<ReturnType<typeof connectDevice>>;
export interface LedgerAccountImport { accounts: DeviceAccount[]; device: Device; provider: 'ledger' }

export function verifyLedgerAccountImport(value: unknown): asserts value is LedgerAccountImport {
  if (isObj(value) && Array.isArray(value.accounts) && value.accounts.every(
    (account) => isObj(account) && typeof account.address === 'string' && typeof account.derivationPath === 'string',
  ) && 'device' in value && value.provider === 'ledger') return;
  throw new Error('Type Error: not a LedgerDeviceImport');
}

export type SignTransactionResult = Awaited<ReturnType<typeof signTransaction>['promise']>;
