import React from 'react';
import type { Networks } from 'src/modules/networks/Networks';
import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import type { Quote2 } from 'src/shared/types/Quote';
import type { CustomConfiguration } from 'src/shared/types/TransactionConfiguration';
import type { QuotesData } from 'src/ui/shared/requests/useQuotes';
import type { SwapFormState2 } from '../types';
import { ProviderSelector } from './ProviderSelector';

export function QuoteDetails({ quote, quotesQuery, configuration, onConfigurationChange, onProviderChange }: {
  quote: Quote2 | null; quotesQuery: QuotesData<Quote2>; formState: SwapFormState2; networks: Networks; address: string;
  configuration: CustomConfiguration; gasPrices: ChainGasPrice | null; onConfigurationChange: (configuration: CustomConfiguration) => void;
  onProviderChange: (quoteId: string | null) => void;
}) {
  if (quotesQuery.isLoading) return <p>Getting quote</p>;
  if (!quote) return null;
  return <details><summary>Quote details</summary><p>Provider: {quote.contractMetadata.name}</p><p>Slippage: {quote.finalSlippage == null ? 'Auto' : `${quote.finalSlippage}%`}</p>
    <ProviderSelector quotes={quotesQuery.quotes ?? []} selectedQuote={quote} onSelect={onProviderChange} onReset={() => onProviderChange(null)} />
    <button onClick={() => onConfigurationChange(configuration)}>Apply settings</button>
  </details>;
}
