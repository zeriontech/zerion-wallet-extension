import React from 'react';
import { FIAT_CURRENCIES } from 'src/modules/currency/currencies';

export function CurrencySelectDialog({ open, onClose, value, onSelect }: { open: boolean; onClose: () => void; value: string | undefined; onSelect: (code: string) => void }) {
  if (!open) return null;
  return <div role="dialog" aria-label="Pay with">{FIAT_CURRENCIES.map((currency) => <button key={currency.code} aria-pressed={currency.code === value} onClick={() => { onSelect(currency.code); onClose(); }}>{currency.symbol} {currency.code.toUpperCase()} {currency.name}</button>)}</div>;
}
