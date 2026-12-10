import React, { useState } from 'react';
import { getAddressesEth, getAddressesSolana } from '@zeriontech/hardware-wallet-connection';
import type { DeviceAccount } from 'src/shared/types/Device';
import type { RpcRequest } from 'src/shared/custom-rpc';
import type { DeviceConnection } from '../types';
type ControllerRequest = Omit<RpcRequest, 'id'>;
export function ImportLedgerAddresses({
  ledger,
  existingAddressesSet,
  onImport,
}: {
  ledger: DeviceConnection;
  existingAddressesSet: Set<string>;
  onImport: (values: DeviceAccount[]) => void;
  handleRequest: (request: ControllerRequest) => Promise<unknown>;
}) {
  const [accounts, setAccounts] = useState<DeviceAccount[] | null>(null);
  const [selected, setSelected] = useState(() => new Set<string>());
  const load = async (ecosystem: 'evm' | 'solana') => {
    const list = await (ecosystem === 'evm'
      ? getAddressesEth({ type: 'ledgerLive', from: 0, count: 5 }, { sessionId: ledger.sessionId })
      : getAddressesSolana(
          { type: 'solanaBip44Change', from: 0, count: 5 },
          { sessionId: ledger.sessionId },
        ));
    setAccounts(
      list.map(({ account, derivationPath }) => ({
        address: account.address,
        name: null,
        derivationPath,
      })),
    );
  };
  if (!accounts)
    return (
      <main>
        <h1>Select Ecosystem</h1>
        <button onClick={() => load('evm')}>Connect Ethereum Address</button>
        <button onClick={() => load('solana')}>Connect Solana Address</button>
      </main>
    );
  const toggle = (address: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(address)) next.delete(address);
      else next.add(address);
      return next;
    });
  return (
    <main>
      <h1>Select Wallets</h1>
      {accounts.map((account) => (
        <label key={account.address}>
          <input
            type="checkbox"
            disabled={existingAddressesSet.has(account.address)}
            checked={selected.has(account.address)}
            onChange={() => toggle(account.address)}
          />
          {account.address}
        </label>
      ))}
      <button
        disabled={!selected.size}
        onClick={() => onImport(accounts.filter(({ address }) => selected.has(address)))}
      >
        Continue{selected.size ? ` (${selected.size})` : ''}
      </button>
    </main>
  );
}
