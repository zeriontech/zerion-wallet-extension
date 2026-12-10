import React from 'react';
import type { DepositQuote } from 'src/modules/zerion-api/types/DepositFlow';

export function ProviderSelectDialog({ open, onClose, quotes, selectedProviderId, countryName, onSelect }: {
  open: boolean;
  onClose: () => void;
  quotes: DepositQuote[];
  selectedProviderId: string | undefined;
  countryName: string | null;
  onSelect: (providerId: string) => void;
}) {
  if (!open) return null;
  return <div role="dialog" aria-label="Provider"><p>Providers operating in {countryName ?? 'your country'}.</p>{quotes.map((quote) => <button key={quote.provider.id} aria-pressed={quote.provider.id === selectedProviderId} onClick={() => { onSelect(quote.provider.id); onClose(); }}>{quote.provider.name} · ≈{quote.amount.quantity}</button>)}</div>;
}
