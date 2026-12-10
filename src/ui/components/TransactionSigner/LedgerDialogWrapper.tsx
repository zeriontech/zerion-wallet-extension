import React, { forwardRef } from 'react';

export const LedgerDialogWrapper = forwardRef<HTMLIFrameElement, { open: boolean; onClose: () => void }>(function LedgerDialogWrapper({ open, onClose }, ref) {
  return <div hidden={!open} role="dialog" aria-modal="true"><button type="button" onClick={onClose}>Close</button><iframe ref={ref} title="Ledger connection" /></div>;
});
