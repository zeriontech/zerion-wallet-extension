import React from 'react';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import type { DepositTarget } from './resolveSendTopUpTarget';

export function SendTopUpCTA({ wallet, depositTarget }: {
  wallet: ExternallyOwnedAccount;
  depositTarget: DepositTarget | null;
}) {
  return <button type="button" data-wallet={wallet.address} data-target={depositTarget?.outputFungibleId}>Top Up Your Wallet</button>;
}
