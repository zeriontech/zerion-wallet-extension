import React, { useId } from 'react';
import BigNumber from 'bignumber.js';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import type { HandleChangeFunction, SwapFormState2 } from './types';
import { FormFieldset } from './FormFieldset';

export function InputPosition({ formState, onChange, onSelectFungible, position, resolvedInputAmount, payFiat }: {
  formState: SwapFormState2; onChange: HandleChangeFunction; onSelectFungible: (chainId: string, fungibleId: string) => void;
  position: FungiblePosition | null; positions: FungiblePosition[]; resolvedInputAmount: string | null; payFiat: BigNumber | null;
}) {
  const id = useId();
  return <FormFieldset inputId={id} startTitle="Pay" endTitle={position ? `Balance: ${position.amount.quantity}` : null}
    startContent={<button type="button" onClick={() => position && onSelectFungible(position.chain.id, position.fungible.id)}>{position?.fungible.symbol ?? 'Select Token'}</button>}
    endContent={<input id={id} inputMode="decimal" value={formState.inputAmount ?? ''} onChange={(event) => onChange('inputAmount', event.currentTarget.value)} />}
    startDescription={resolvedInputAmount} endDescription={payFiat?.toFixed() ?? null} />;
}
