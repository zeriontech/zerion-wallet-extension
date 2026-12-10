import React from 'react';
import type { AddEthereumChainParameter } from 'src/modules/ethereum/types/AddEthereumChainParameter';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
export function RpcUrlForm({
  network,
  prevNetwork,
  isSubmitting,
  onSubmit,
  onKeepCurrent,
  rpcUrlHelpHref,
}: {
  network: NetworkInfo;
  prevNetwork: NetworkInfo;
  rpcUrlHelpHref: string;
  isSubmitting: boolean;
  onSubmit: (chain: string, result: AddEthereumChainParameter) => void;
  onKeepCurrent: () => void;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const url = String(new FormData(event.currentTarget).get('rpcUrlUser'));
        onSubmit(network.id, {
          chainId: network.id,
          chainName: network.name,
          nativeCurrency: {
            name: network.baseAsset?.name ?? '',
            symbol: network.baseAsset?.symbol ?? '',
            decimals: 18,
          },
          rpcUrls: [url],
        });
      }}
    >
      <label>
        Current RPC URL
        <input readOnly value={prevNetwork.rpcUrlUser ?? prevNetwork.publicRpcUrl ?? ''} />
      </label>
      <label>
        New RPC URL
        <input
          name="rpcUrlUser"
          type="url"
          defaultValue={network.rpcUrlUser ?? network.publicRpcUrl ?? ''}
          required
        />
      </label>
      <a href={rpcUrlHelpHref}>What is RPC URLs and Potential Risks</a>
      <button type="button" onClick={onKeepCurrent}>
        Keep Current
      </button>
      <button disabled={isSubmitting}>{isSubmitting ? 'Loading...' : 'Accept'}</button>
    </form>
  );
}
