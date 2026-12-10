import React, { useState } from 'react';
import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import type { Quote2 } from 'src/shared/types/Quote';
import type { CustomConfiguration } from 'src/shared/types/TransactionConfiguration';
import type { QuotesData } from 'src/ui/shared/requests/useQuotes';
import type { SwapFormState2 } from '../types';
import { buildSimulationTransactions } from './buildSimulationTransactions';
import { isDisabled, resolveLabel, resolveLinkTarget } from './resolveSwapButtonState';
import { simulateSwapQuote, type SimulationResult } from './simulateSwapQuote';

export type { SimulationResult };

export function SwapButton({ address, formState, configuration, quote, quotesQuery, gasPrices, simulated, signing, isCrossEcosystem, receiverEcosystemMismatch, isCrossChain, onSimulationCompleted, onSign, dangerTitle, onCancel }: {
  address: string; formState: SwapFormState2; configuration: CustomConfiguration; quote: Quote2 | null; quotesQuery: QuotesData<Quote2>;
  gasPrices: ChainGasPrice | null; simulated: boolean; signing: boolean; isCrossEcosystem: boolean; receiverEcosystemMismatch: boolean;
  isCrossChain: boolean; onSimulationCompleted: (result: SimulationResult) => void; onSign: () => void; dangerTitle?: string; onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const state = busy ? 'simulating' : 'idle';
  const disabled = isDisabled({ quote, formState, state, simulated, signing, isCrossEcosystem, receiverEcosystemMismatch });
  const label = dangerTitle ?? resolveLabel({ quote, formState, quotesQuery, state, simulated, isCrossEcosystem, receiverEcosystemMismatch, isCrossChain });
  const target = resolveLinkTarget(quote);
  const fire = async () => {
    if (simulated) return onSign();
    if (!quote) return;
    setBusy(true);
    try {
      const result = await simulateSwapQuote({ address, chain: formState.inputChain, quote, transactions: buildSimulationTransactions(quote, configuration, gasPrices), currency: 'usd', origin: window.location.origin, source: 'mainnet' });
      onSimulationCompleted(result);
    } finally { setBusy(false); }
  };
  if (target && !disabled) return <a href={`#${target}`}>{label}</a>;
  return <div><button disabled={disabled} onClick={() => void fire()}>{label}</button>{dangerTitle ? <button onClick={onCancel}>Cancel</button> : null}</div>;
}
