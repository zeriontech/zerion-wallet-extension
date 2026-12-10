import React, { useMemo, useRef } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { toTypedData } from 'src/modules/ethereum/message-signing/prepareTypedData';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import { invariant } from 'src/shared/invariant';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import { SignMessageButton, type SignMsgBtnHandle } from 'src/ui/components/SignMessageButton';
import { SiteFaviconImg } from 'src/ui/components/SiteFaviconImg';
import { WalletAvatar } from 'src/ui/components/WalletAvatar';
import { WalletDisplayName } from 'src/ui/components/WalletDisplayName';
import { walletPort, windowPort } from 'src/ui/shared/channels';
import { TypedDataAdvancedView } from './TypedDataAdvancedView';

function TypedDataRequest({
  wallet,
  origin,
  windowId,
  clientScope,
  typedData,
}: {
  wallet: ExternallyOwnedAccount;
  origin: string;
  windowId: string;
  clientScope: string | null;
  typedData: TypedData;
}) {
  const signer = useRef<SignMsgBtnHandle>(null);
  const payload = useMemo(() => JSON.stringify(typedData), [typedData]);
  const mutation = useMutation({
    mutationFn: () => {
      invariant(signer.current, 'SignMessageButton not found');
      return signer.current.signTypedData_v4({
        typedData: payload,
        initiator: origin,
        clientScope: clientScope || 'External Dapp',
      });
    },
    onSuccess: (signature) => windowPort.confirm(windowId, signature),
  });
  return (
    <main style={{ display: 'grid', gap: 16, padding: 16 }}>
      <header style={{ textAlign: 'center' }}>
        <SiteFaviconImg url={origin} size={64} alt={`Logo for ${origin}`} />
        <h1>Sign Message</h1>
        <div>{origin}</div>
        <div><WalletAvatar address={wallet.address} size={20} /><WalletDisplayName wallet={wallet} /></div>
      </header>
      <details>
        <summary>Data</summary>
        <TypedDataAdvancedView typedData={typedData} />
      </details>
      {mutation.isError ? <div role="alert">{String(mutation.error)}</div> : null}
      <footer style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <button type="button" onClick={() => windowPort.reject(windowId)}>Cancel</button>
        <SignMessageButton
          ref={signer}
          wallet={wallet}
          onClick={() => mutation.mutate()}
          disabled={mutation.isLoading}
          holdToSign={false}
          bluetoothSupportEnabled={false}
        />
      </footer>
    </main>
  );
}

export function SignTypedData() {
  const [params] = useSearchParams();
  const walletQuery = useQuery({
    queryKey: ['wallet/uiGetCurrentWallet'],
    queryFn: () => walletPort.request<string, undefined, ExternallyOwnedAccount>('uiGetCurrentWallet'),
    useErrorBoundary: true,
  });
  if (walletQuery.isLoading || !walletQuery.data) return null;
  const origin = params.get('origin');
  const typedDataRaw = params.get('typedDataRaw');
  const windowId = params.get('windowId');
  invariant(origin, 'origin get-parameter is required for this view');
  invariant(typedDataRaw, 'typedDataRaw get-parameter is required for this view');
  invariant(windowId, 'windowId get-parameter is required');
  return (
    <TypedDataRequest
      wallet={walletQuery.data}
      origin={origin}
      windowId={windowId}
      clientScope={params.get('clientScope')}
      typedData={toTypedData(typedDataRaw)}
    />
  );
}
