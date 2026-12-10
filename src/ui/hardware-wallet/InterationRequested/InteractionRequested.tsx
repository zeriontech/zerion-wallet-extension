import React from 'react';
import type { UserInteractionRequested } from '@zeriontech/hardware-wallet-connection';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
export function InteractionRequested({
  kind,
  ecosystem,
}: {
  kind: UserInteractionRequested;
  ecosystem: BlockchainType;
}) {
  if (!kind || kind === 'none') return null;
  const messages: Record<UserInteractionRequested, string> = {
    none: '',
    'unlock-device': 'Unlock Device',
    'allow-secure-connection': 'Allow Secure Connection',
    'confirm-open-app': `Confirm Open ${ecosystem === 'solana' ? 'Solana' : 'Ethereum'} App`,
    'sign-transaction': 'Sign Transaction',
    'sign-typed-data': 'Sign Typed Data',
    'allow-list-apps': 'Allow List Apps',
    'verify-address': 'Verify Address',
    'sign-personal-message': 'Sign Personal Message',
    'sign-delegation-authorization': 'Sign Delegation Authorization',
    'web3-checks-opt-in': 'Web3 Checks Opt-in',
    'verify-safe-address': 'Verify Safe Address',
  };
  return <p>{messages[kind] ?? 'Follow the instructions on your Ledger'}</p>;
}
