import React, { useId } from 'react';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { Chain } from 'src/modules/networks/Chain';
import type { PartiallyRequired } from 'src/shared/type-utils/PartiallyRequired';
import { valueToHex } from 'src/shared/units/valueToHex';

function parseNonce(value: string): string | null {
  if (!value) return null;
  return valueToHex(value.startsWith('0x') ? value : Number(value));
}

export function NonceDialogForm({ defaultValue, placeholder, onSubmit }: { defaultValue: string; placeholder: string; onSubmit: (nonce: string | null) => void }) {
  const id = useId();
  return <form onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); onSubmit(parseNonce(String(data.get('nonce') ?? ''))); }}>
    <label htmlFor={id}>Nonce</label><input id={id} name="nonce" defaultValue={defaultValue} placeholder={placeholder} pattern="^0x[\dabcdef]+|\d+" />
    <button type="button" onClick={() => onSubmit(null)}>Reset</button><button>Save</button>
  </form>;
}

export function NonceLine({ transaction, userNonce, onChange }: {
  transaction: PartiallyRequired<Pick<IncomingTransaction, 'from' | 'nonce'>, 'from'>;
  chain: Chain;
  userNonce: string | null;
  onChange: null | ((nonce: string | null) => void);
}) {
  const value = userNonce ?? transaction.nonce;
  return <button type="button" disabled={!onChange} onClick={() => onChange?.(userNonce)}>Nonce {value == null ? '—' : parseInt(String(value))}</button>;
}
