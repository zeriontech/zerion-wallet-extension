import React, { useCallback, useState } from 'react';
import { SwapButtonOnboardingDialog } from './SwapButtonOnboardingDialog';

export function useSwapButtonOnboardingGate({ fire, simulated }: { fire: () => void; simulated: boolean }): { guardedFire: () => void; dialog: React.ReactNode } {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const guardedFire = useCallback(() => { if (!simulated && !shown) setOpen(true); else fire(); }, [fire, shown, simulated]);
  return { guardedFire, dialog: <SwapButtonOnboardingDialog open={open} onClose={() => setOpen(false)} onConfirm={() => { setOpen(false); setShown(true); fire(); }} /> };
}
