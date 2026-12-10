import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { invariant } from 'src/shared/invariant';
import { decodeMasked } from 'src/shared/wallet/encode-locally';
import { VerifyUser } from 'src/ui/components/VerifyUser';
import { usePrivateKey } from './usePrivateKey';

function PrivateKey({ address }: { address: string }) {
  const query = usePrivateKey(address);
  if (query.isLoading) return <p>Loading…</p>;
  if (!query.data) throw new Error('Could not get private key');
  const key = decodeMasked(query.data as Parameters<typeof decodeMasked>[0]);
  return (
    <>
      <p>Your private key can be used to access all of your funds. Do not share it with anyone</p>
      <code>{key}</code>
      <button onClick={() => navigator.clipboard.writeText(key)}>Copy to Clipboard</button>
    </>
  );
}
export function RevealPrivateKey() {
  const [params, setParams] = useSearchParams();
  const groupId = params.get('groupId');
  const address = params.get('address');
  invariant(groupId, 'groupId param is required for RevealPrivateKey view');
  invariant(address, 'address param is required for RevealPrivateKey view');
  const navigate = useNavigate();
  if (params.get('step') !== 'revealSecret')
    return (
      <main>
        <h1>Private Key Export</h1>
        <VerifyUser
          text="Verification is required to show your private key"
          onSuccess={() => {
            const next = new URLSearchParams(params);
            next.set('step', 'revealSecret');
            setParams(next, { replace: true });
          }}
        />
      </main>
    );
  return (
    <main>
      <PrivateKey address={address} />
      <button onClick={() => navigate('/')}>Done</button>
    </main>
  );
}
