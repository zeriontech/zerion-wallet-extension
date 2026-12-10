import React, { useState } from 'react';
import { connectDevice, transports } from '@zeriontech/hardware-wallet-connection';
import type { DeviceConnection } from '../types';
export function ConnectLedgerDevice({
  bluetoothSupportEnabled,
  onConnect,
  onBluetoothEnabled,
}: {
  bluetoothSupportEnabled: boolean | null;
  onConnect: (data: DeviceConnection) => void;
  onBluetoothEnabled: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const connect = async (bluetooth: boolean) => {
    setBusy(true);
    try {
      if (bluetooth) onBluetoothEnabled();
      onConnect(
        await connectDevice({
          transportIdentifier: bluetooth ? transports.bluetooth : transports.hid,
        }),
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <section>
      <h1>Connect Ledger</h1>
      <p>Unlock your Ledger and open the correct app.</p>
      <button disabled={busy} onClick={() => connect(false)}>
        Connect via USB
      </button>
      {bluetoothSupportEnabled !== false && (
        <button disabled={busy} onClick={() => connect(true)}>
          Connect via Bluetooth
        </button>
      )}
    </section>
  );
}
