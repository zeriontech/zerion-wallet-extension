import React from 'react';
import type { AddEthereumChainParameter } from 'src/modules/ethereum/types/AddEthereumChainParameter';
export function NetworkCreateSuccess({
  chainConfig,
  onDone,
}: {
  chainConfig: AddEthereumChainParameter;
  paddingTop?: number;
  onDone: () => void;
}) {
  return (
    <main>
      <h1>{chainConfig.chainName || chainConfig.chainId}</h1>
      <h2>added successfully!</h2>
      <p>{chainConfig.rpcUrls[0]}</p>
      <button onClick={onDone}>Close</button>
    </main>
  );
}
