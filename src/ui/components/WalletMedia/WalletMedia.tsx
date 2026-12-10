import React from 'react';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import type { UITextProps } from 'src/ui/ui-kit/UIText';
import { WalletAvatar } from '../WalletAvatar';
import { WalletDisplayName } from '../WalletDisplayName';

export enum Composition {
  nameAndPortfolio,
  name,
}

export function WalletMedia({
  wallet,
  composition,
  iconSize,
  activeIndicator,
}: {
  wallet: ExternallyOwnedAccount;
  composition: Composition;
  activeIndicator: boolean;
  iconSize: number;
  textKind?: UITextProps['kind'];
  detailTextKind?: UITextProps['kind'];
}) {
  if (composition !== Composition.nameAndPortfolio && composition !== Composition.name)
    throw new Error('Unexpected Composition enum value');
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <WalletAvatar address={wallet.address} size={iconSize} active={activeIndicator} />
      <WalletDisplayName wallet={wallet} />
    </div>
  );
}
