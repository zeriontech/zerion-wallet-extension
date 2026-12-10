import React from 'react';

export function SwapButtonOnboardingDialog({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: () => void }) {
  return open ? <div role="dialog"><h1>Set. Tap. Swap.</h1><p>Swaps now happen in one tap, with every transaction scanned for risks.</p><button onClick={onClose}>Cancel</button><button onClick={onConfirm}>Continue Swap</button></div> : null;
}
