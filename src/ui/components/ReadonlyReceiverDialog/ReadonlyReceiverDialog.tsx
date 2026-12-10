import React, { useState } from 'react';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import { normalizeAddress } from 'src/shared/normalizeAddress';

export function ReadonlyReceiverDialog({ open, onClose, wallet, onProceed }: {
  open: boolean; onClose: () => void; wallet: ExternallyOwnedAccount | null;
  onProceed: (params: { dontShowAgain: boolean }) => void;
}) {
  const [dontShowAgain, setDontShowAgain] = useState(false);
  if (!open) return null;
  const close = () => { setDontShowAgain(false); onClose(); };
  return <div role="dialog" aria-modal="true">
    <h2>The wallet you’ve selected is read-only</h2>
    <p>You’ll need to import the private keys or recovery phrase to access the funds</p>
    {wallet ? <p>{wallet.name || 'Wallet'}<br />{normalizeAddress(wallet.address)}</p> : null}
    <label>Don’t show for this wallet <input type="checkbox" checked={dontShowAgain} onChange={(event) => setDontShowAgain(event.target.checked)} /></label>
    <button type="button" onClick={close}>Back</button>
    <button type="button" onClick={() => { onProceed({ dontShowAgain }); setDontShowAgain(false); }}>Proceed Anyway</button>
  </div>;
}
