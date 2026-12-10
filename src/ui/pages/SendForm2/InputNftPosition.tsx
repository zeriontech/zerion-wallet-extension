import React, { useEffect, useId } from 'react';
import type { NftPosition } from 'src/modules/zerion-api/requests/wallet-get-nft-positions';
import { isNftAmountEditable } from './shared/nftRequestAmount';
import type { HandleChangeFunction, SendFormState2 } from './types';
import { FormFieldset } from './FormFieldset';
import { NftSelectorButton } from './NftSelectorButton';

export function InputNftPosition({
  formState,
  onChange,
  nftPosition,
  onOpenSelector,
  onAmountDraft,
}: {
  formState: SendFormState2;
  onChange: HandleChangeFunction;
  nftPosition: NftPosition | null;
  onOpenSelector: () => void;
  onAmountDraft: (raw: string) => void;
}) {
  const id = useId();
  const editable = isNftAmountEditable(nftPosition);
  useEffect(() => {
    if (!editable && formState.nftAmount !== '1') onChange('nftAmount', '1');
  }, [editable, formState.nftAmount, onChange]);
  return <FormFieldset inputId={id} startTitle="NFT" endTitle={null}
    startContent={<NftSelectorButton position={nftPosition} onClick={onOpenSelector} />}
    endContent={editable ? <input id={id} value={formState.nftAmount ?? ''} inputMode="numeric" onChange={(event) => { const value = event.currentTarget.value.replace(/\s/g, ''); if (/^\d*$/.test(value)) { onAmountDraft(value); onChange('nftAmount', value); } }} /> : '1'}
    startDescription={editable ? `Balance: ${nftPosition?.amount.quantity ?? ''}` : null}
    endDescription={null} />;
}
