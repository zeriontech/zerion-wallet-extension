import React, { useRef } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ethers } from 'ethers';
import { useSearchParams } from 'react-router-dom';
import { toUtf8String } from 'src/modules/ethereum/message-signing/toUtf8String';
import { isSolanaAddress } from 'src/modules/solana/shared';
import { invariant } from 'src/shared/invariant';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import { SignMessageButton, type SignMsgBtnHandle } from 'src/ui/components/SignMessageButton';
import { SiteFaviconImg } from 'src/ui/components/SiteFaviconImg';
import { WalletAvatar } from 'src/ui/components/WalletAvatar';
import { WalletDisplayName } from 'src/ui/components/WalletDisplayName';
import { walletPort, windowPort } from 'src/ui/shared/channels';

function MessageRequest({
  wallet,
  origin,
  message,
  windowId,
  clientScope,
}: {
  wallet: ExternallyOwnedAccount;
  origin: string;
  message: string;
  windowId: string;
  clientScope: string | null;
}) {
  const signer = useRef<SignMsgBtnHandle>(null);
  const mutation = useMutation({
    mutationFn: async () => {
      invariant(signer.current, 'SignMessageButton not found');
      if (isSolanaAddress(wallet.address)) {
        invariant(ethers.isHexString(message), 'Solana message is expected to be serialized to hex string');
        return signer.current.signMessage({
          messageHex: message,
          initiator: origin,
          clientScope: clientScope || 'External Dapp',
        });
      }
      return signer.current.personalSign({
        params: [message],
        initiator: origin,
        clientScope: clientScope || 'External Dapp',
      });
    },
    onSuccess: (signature) => windowPort.confirm(windowId, signature),
  });
  const text = toUtf8String(message);
  return (
    <main style={{ display: 'grid', gap: 16, padding: 16 }}>
      <header style={{ textAlign: 'center' }}>
        <SiteFaviconImg url={origin} size={64} alt={`Logo for ${origin}`} />
        <h1>Sign Message</h1>
        <div>{origin}</div>
        <div><WalletAvatar address={wallet.address} size={20} /><WalletDisplayName wallet={wallet} /></div>
      </header>
      <section><strong>Message</strong><pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{text}</pre></section>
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

export function SignMessage() {
  const [params] = useSearchParams();
  const walletQuery = useQuery({
    queryKey: ['wallet/uiGetCurrentWallet'],
    queryFn: () => walletPort.request<string, undefined, ExternallyOwnedAccount>('uiGetCurrentWallet'),
    useErrorBoundary: true,
  });
  if (walletQuery.isLoading || !walletQuery.data) return null;
  const origin = params.get('origin');
  const message = params.get('message');
  const windowId = params.get('windowId');
  invariant(origin, 'origin get-parameter is required for this view');
  invariant(message, 'message get-parameter is required for this view');
  invariant(windowId, 'windowId get-parameter is required');
  return <MessageRequest wallet={walletQuery.data} origin={origin} message={message} windowId={windowId} clientScope={params.get('clientScope')} />;
}
