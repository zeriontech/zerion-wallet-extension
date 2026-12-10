import React, { useId } from 'react';
import BigNumber from 'bignumber.js';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import type { Networks } from 'src/modules/networks/Networks';
import type { InputKind } from 'src/ui/components/AmountInput/inputKind';
import type { PriceImpact } from './shared/price-impact';
import { FormFieldset } from './FormFieldset';

export function OutputPosition({ onSelectFungible, position, outputAmount, receiveFiat, defaultPending }: {
  onSelectFungible: (chainId: string, fungibleId: string) => void; position: FungiblePosition | null; outputAmount: string | null;
  receiveFiat: BigNumber | null; positions: FungiblePosition[]; receiverPositions: FungiblePosition[]; networks: Networks; priceImpact: PriceImpact | null;
  inputChainId: string | null; outputChainId: string | null; inputKind: InputKind; defaultPending: boolean;
}) {
  const id = useId();
  return <FormFieldset inputId={id} startTitle="Receive" endTitle={null}
    startContent={defaultPending ? 'Loading…' : <button type="button" onClick={() => position && onSelectFungible(position.chain.id, position.fungible.id)}>{position?.fungible.symbol ?? 'Select Token'}</button>}
    endContent={<output id={id}>{outputAmount ?? '0'}</output>} startDescription={position ? `Balance: ${position.amount.quantity}` : null} endDescription={receiveFiat?.toFixed() ?? null} />;
}
