import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { nanoid } from 'nanoid';
import { ConnectLedgerDevice } from './ConnectLedgerDevice';
import { ImportLedgerAddresses } from './ImportLedgerAddresses';
import { DeviceController, SignConnector } from './SignConnector/SignConnector';
import { verifySandbox } from './shared/verifySandbox';
import type { DeviceConnection } from './types';

function LedgerApp() {
  const search = useMemo(() => new URLSearchParams(window.location.search), []);
  const [ledger, setLedger] = useState<DeviceConnection | null>(null);
  const [controller] = useState(() => new DeviceController());
  useEffect(() => controller.listen(), [controller]);
  useEffect(() => {
    void verifySandbox();
  }, []);
  if (window.location.hash.startsWith('#/signConnector')) return <SignConnector />;
  if (ledger)
    return (
      <ImportLedgerAddresses
        ledger={ledger}
        existingAddressesSet={new Set(search.get('existingAddresses[]')?.split(',') ?? [])}
        handleRequest={(request) => controller.request(request)}
        onImport={(accounts) => {
          const device = ledger.device as unknown as {
            id: number;
            vendorId?: number;
            name?: string;
          };
          window.parent.postMessage(
            {
              id: nanoid(),
              method: 'ledger/import',
              params: {
                accounts,
                device: {
                  productId: device.id,
                  vendorId: device.vendorId,
                  productName: device.name,
                },
                provider: 'ledger',
              },
            },
            window.location.origin,
          );
        }}
      />
    );
  return (
    <ConnectLedgerDevice
      bluetoothSupportEnabled={
        search.get('supportBluetooth') === null ? null : search.get('supportBluetooth') === 'true'
      }
      onBluetoothEnabled={() =>
        window.parent.postMessage(
          { id: nanoid(), method: 'ledger/enable-bluetooth' },
          window.location.origin,
        )
      }
      onConnect={(connection) => {
        if ((search.get('strategy') ?? 'import') === 'connect')
          window.parent.postMessage(
            { id: nanoid(), method: 'ledger/connect' },
            window.location.origin,
          );
        else setLedger(connection);
      }}
    />
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<LedgerApp />);
