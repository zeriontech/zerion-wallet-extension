import React from 'react';
import { OnboardingAnimation } from './OnboardingAnimation';

export function SwapOnboardingDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return open ? <div role="dialog"><OnboardingAnimation /><h1>Swap tokens</h1><p>Trade tokens across supported networks.</p><button onClick={onClose}>Get Started</button></div> : null;
}
