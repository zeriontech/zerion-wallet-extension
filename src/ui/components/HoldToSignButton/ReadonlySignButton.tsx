import React from 'react';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
export function ReadonlySignButton({ wallet }: { wallet: ExternallyOwnedAccount }) { return <button type="button" title={wallet.address}>Import Wallet</button>; }
