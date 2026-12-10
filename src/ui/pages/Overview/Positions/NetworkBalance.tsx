import React from 'react';
import type { BlockchainType } from 'src/shared/wallet/classifiers';

export function NetworkBalance({
  value,
  standard = 'evm',
  selectedChain,
  dappChain,
  onChange,
  showAllNetworksOption = true,
}: {
  value: React.ReactNode | null;
  standard?: BlockchainType;
  selectedChain: string | null;
  dappChain: string | null;
  onChange(value: string | null): void;
  showAllNetworksOption?: boolean;
}) {
  const chain = selectedChain || dappChain;
  return (
    <header data-standard={standard}>
      <button
        disabled={standard === 'solana'}
        onClick={() => showAllNetworksOption && onChange(null)}
      >
        {chain || 'All Networks'}
      </button>
      {value}
    </header>
  );
}
