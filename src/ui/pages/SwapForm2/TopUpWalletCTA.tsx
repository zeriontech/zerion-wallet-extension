import React from 'react';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import type { DepositTarget } from '../SendForm2/resolveSendTopUpTarget';

export function TopUpWalletCTA({ wallet, label, depositTarget }: { wallet: ExternallyOwnedAccount; label: string; depositTarget: DepositTarget | null }) {
  const search = depositTarget ? `?${new URLSearchParams({ outputFungibleId: depositTarget.outputFungibleId, outputChain: depositTarget.outputChain })}` : '';
  return <a href={`#/deposit${search}`} data-address={wallet.address}>{label}</a>;
}
