import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { invariant } from 'src/shared/invariant';
import { walletPort, windowPort } from 'src/ui/shared/channels';
import type { AddEthereumChainParameter } from 'src/modules/ethereum/types/AddEthereumChainParameter';
import { toNetworkInfo } from 'src/modules/networks/helpers';
import { updateNetworks } from 'src/modules/networks/networks-store.client';
export function AddEthereumChain() {
  const [params] = useSearchParams();
  const origin = params.get('origin');
  const windowId = params.get('windowId');
  const encoded = params.get('addEthereumChainParameter');
  invariant(origin, 'origin get-parameter is required for this view');
  invariant(windowId, 'windowId get-parameter is required for this view');
  invariant(encoded, 'addEtheretumChainParameter get-parameter is required for this view');
  const chain = JSON.parse(encoded) as AddEthereumChainParameter;
  const approve = async () => {
    await walletPort.request('addEthereumChain', {
      values: [chain],
      origin,
      chain: toNetworkInfo(chain, null).id,
      prevChain: null,
    });
    await updateNetworks();
    await windowPort.confirm(windowId, null);
  };
  return (
    <main>
      <h1>Add network</h1>
      <p>{new URL(origin).hostname} suggests you add this network</p>
      <h2>{chain.chainName}</h2>
      <dl>
        <dt>RPC URL</dt>
        <dd>{chain.rpcUrls[0]}</dd>
        <dt>Chain ID</dt>
        <dd>{chain.chainId}</dd>
        <dt>Currency Symbol</dt>
        <dd>{chain.nativeCurrency.symbol}</dd>
      </dl>
      <button onClick={() => windowPort.reject(windowId)}>Reject</button>
      <button onClick={approve}>Add</button>
    </main>
  );
}
