import React from 'react';
import type { Networks } from 'src/modules/networks/Networks';
import type { HandleChangeFunction, SwapFormState2 } from '../types';

export function ReceiverAddressSelector({ formState, onChange, isCrossEcosystem, receiverEcosystemMismatch, receiveToAnotherAddress }: {
  formState: SwapFormState2; onChange: HandleChangeFunction; networks: Networks; isCrossEcosystem: boolean;
  receiverEcosystemMismatch: boolean; receiveToAnotherAddress: boolean;
}) {
  if (!isCrossEcosystem && !(formState.inputChain !== formState.outputChain && receiveToAnotherAddress)) return null;
  return <label>Recipient Address<input aria-invalid={receiverEcosystemMismatch} value={formState.to ?? ''} onChange={(event) => onChange('to', event.currentTarget.value || undefined)} /></label>;
}
