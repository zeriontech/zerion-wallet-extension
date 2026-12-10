import React from 'react';
import type { Quote2 } from 'src/shared/types/Quote';

export function ProviderSelector({ quotes, selectedQuote, onSelect, onReset }: { quotes: Quote2[]; selectedQuote: Quote2 | null; onSelect: (quoteId: string) => void; onReset: () => void }) {
  return <section><p>Zerion finds the most efficient path for your trade across top DEX aggregators.</p>{quotes.map((quote, index) => <button key={quote.contractMetadata.id} aria-pressed={selectedQuote?.contractMetadata.id === quote.contractMetadata.id} onClick={() => onSelect(quote.contractMetadata.id)}>{index + 1}. {quote.contractMetadata.name} · {quote.outputAmount.quantity}</button>)}<button onClick={onReset}>Auto-select first rate</button></section>;
}
