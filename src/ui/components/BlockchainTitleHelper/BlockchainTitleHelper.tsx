import React from 'react';
import type { BlockchainType } from 'src/shared/wallet/classifiers';

export function BlockchainTitleHelper({ kind }: { kind: BlockchainType }) {
  return <span>{kind === 'solana' ? 'Solana wallets' : 'Ethereum wallets'}</span>;
}
