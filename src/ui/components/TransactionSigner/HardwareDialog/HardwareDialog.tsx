import React from 'react';
import { TransactionStepper } from '../../TransactionStepper';
import { useHardwareDialogSession } from './useHardwareDialogSession';

export function HardwareDialog({ ledgerDialogOpen }: { ledgerDialogOpen: boolean }) {
  const session = useHardwareDialogSession();
  if (!session.visible || ledgerDialogOpen) return null;
  const pending = session.terminal == null;
  return <div role="dialog" aria-modal="true"><h2>{session.terminal === 'success' ? 'Transaction complete' : session.terminal === 'failed' ? 'Transaction failed' : 'Confirm on your hardware wallet'}</h2><TransactionStepper steps={session.steps} />{session.errorMessage ? <p>{session.errorMessage}</p> : null}{!pending ? <button type="button" onClick={session.reset}>Close</button> : null}</div>;
}
