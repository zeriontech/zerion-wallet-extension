import React, { useId } from 'react';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import type { HandleChangeFunction, SendFormState2 } from './types';
import { FormFieldset } from './FormFieldset';

export function InputPosition({
  formState,
  onChange,
  position,
  onOpenSelector,
  onAmountDraft,
}: {
  formState: SendFormState2;
  onChange: HandleChangeFunction;
  position: FungiblePosition | null;
  resolvedInputAmount: string | null;
  onOpenSelector: () => void;
  onAmountDraft: (raw: string) => void;
}) {
  const id = useId();
  return <FormFieldset inputId={id} startTitle="Send" endTitle={null}
    startContent={<button type="button" onClick={onOpenSelector}>{position?.fungible.symbol ?? 'Select Token'}</button>}
    endContent={<input id={id} value={formState.inputAmount ?? ''} inputMode="decimal" onChange={(event) => { const value = event.currentTarget.value.replace(/\s/g, ''); onAmountDraft(value); onChange('inputAmount', value); }} />}
    startDescription={`Balance: ${position?.amount.quantity ?? ''}`} endDescription={null} />;
}
