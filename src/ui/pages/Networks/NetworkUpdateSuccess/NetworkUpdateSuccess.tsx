import React from 'react';
import type { AddEthereumChainParameter } from 'src/modules/ethereum/types/AddEthereumChainParameter';
export function NetworkUpdateSuccess({
  chainConfig,
  prevChainConfig,
  onClose,
}: {
  chainConfig: AddEthereumChainParameter;
  prevChainConfig: AddEthereumChainParameter;
  onClose: () => void;
}) {
  return (
    <main>
      <h1>{chainConfig.chainName || chainConfig.chainId}</h1>
      <h2>RPC URL updated successfully!</h2>
      <p>
        {prevChainConfig.rpcUrls[0]} → {chainConfig.rpcUrls[0]}
      </p>
      <button onClick={onClose}>Close</button>
    </main>
  );
}
