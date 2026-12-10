import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { invariant } from 'src/shared/invariant';
import { windowPort } from 'src/ui/shared/channels';
export function SwitchEthereumChain() {
  const [params] = useSearchParams();
  const origin = params.get('origin');
  const chainId = params.get('chainId');
  invariant(origin, 'origin get-parameter is required for this view');
  invariant(chainId, 'This view requires a chainId get-param');
  const finish = (accept: boolean) => {
    const id = params.get('windowId');
    invariant(id, 'windowId get-parameter is required');
    return accept ? windowPort.confirm(id, null) : windowPort.reject(id);
  };
  return (
    <main>
      <h1>Switch network</h1>
      <p>{new URL(origin).hostname} suggests you switch current network</p>
      <p>Chain ID: {chainId}</p>
      <button onClick={() => finish(false)}>Reject</button>
      <button onClick={() => finish(true)}>Approve</button>
    </main>
  );
}
