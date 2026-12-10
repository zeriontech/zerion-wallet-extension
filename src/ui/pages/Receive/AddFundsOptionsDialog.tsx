import React from 'react';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';

export function AddFundsOptionsContent({ wallet, analytics, depositTarget = null }: { wallet: ExternallyOwnedAccount; analytics: { pathname: string; address: string }; depositTarget?: unknown | null }) {
  return <nav data-pathname={analytics.pathname} data-address={analytics.address} data-deposit-target={depositTarget ? 'set' : undefined}><a href={`/receive?address=${encodeURIComponent((wallet as any).address || analytics.address)}`}>Receive</a></nav>;
}

export function AddFundsOptionsDialog({ wallet, dialogRef, analytics }: { wallet: ExternallyOwnedAccount; dialogRef: React.RefObject<HTMLDialogElement>; analytics: { pathname: string; address: string } }) {
  return <dialog ref={dialogRef}><h2>Add Funds</h2><AddFundsOptionsContent wallet={wallet} analytics={analytics} /></dialog>;
}
