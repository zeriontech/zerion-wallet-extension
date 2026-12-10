import React from 'react';
import { useSearchParams } from 'react-router-dom';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { invariant } from 'src/shared/invariant';
import { windowPort } from 'src/ui/shared/channels';
export function TestnetModeGuard() {
  const [params] = useSearchParams();
  const windowId = params.get('windowId');
  const value = params.get('targetNetwork');
  invariant(windowId, 'windowId get-parameter is required');
  invariant(value, 'targetNetwork get-parameter is required');
  const network = JSON.parse(value) as NetworkInfo;
  return (
    <main>
      <h1>Switching to {network.name}?</h1>
      <p>
        Testnet mode is currently active. Would you like to disable it and interact with{' '}
        {network.name} instead?
      </p>
      <button onClick={() => windowPort.confirm(windowId, {})}>Disable and Continue</button>
      <button onClick={() => windowPort.reject(windowId)}>Cancel</button>
    </main>
  );
}
