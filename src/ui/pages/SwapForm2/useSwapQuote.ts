import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useCurrency } from 'src/modules/currency/useCurrency';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
import { filterQuotesByIntentCapability, type Quote2 } from 'src/shared/types/Quote';
import { resolveInputAmount } from 'src/ui/components/AmountInput/inputKind';
import type { QuotesData } from 'src/ui/shared/requests/useQuotes';
import { createSwapQuotesV3Url } from 'src/ui/shared/requests/createSwapQuotesV3Url';
import { useEventSource } from 'src/ui/shared/requests/useEventSource';
import type { SwapFormState2 } from './types';
import { isReceiverReadyForQuote } from './shared/getCrossEcosystemState';
import { selectSwapQuote } from './selectSwapQuote';

export function useSwapQuote({ address, formState, inputPosition, outputPosition, isCrossEcosystem, outputEcosystem, allowIntents }: {
  address: string; formState: SwapFormState2; inputPosition: FungiblePosition | null; outputPosition: FungiblePosition | null;
  isCrossEcosystem: boolean; outputEcosystem: BlockchainType | null; allowIntents: boolean;
}) {
  const { currency } = useCurrency();
  const { pathname } = useLocation();
  const [userQuoteId, setUserQuoteId] = useState<string | null>(null);
  const resolvedInputAmount = useMemo(() => formState.inputAmount ? resolveInputAmount({ rawValue: formState.inputAmount, inputKind: formState.inputKind ?? 'token', price: inputPosition?.fungible.meta.price ?? null, balance: inputPosition?.amount.quantity ?? null, isMax: formState.inputAmountIsMax === 'true' }) : null, [formState, inputPosition]);
  const receiverReady = isReceiverReadyForQuote({ isCrossEcosystem, outputEcosystem, to: formState.to });
  const enabled = Boolean(inputPosition && outputPosition && resolvedInputAmount && receiverReady);
  const requestState = useMemo(() => ({
    inputChain: formState.inputChain,
    outputChain: formState.outputChain,
    inputFungibleId: formState.inputFungibleId,
    outputFungibleId: formState.outputFungibleId,
    inputAmount: resolvedInputAmount ?? '',
    to: formState.to,
    slippage: formState.slippage,
  }), [formState, resolvedInputAmount]);
  const url = enabled ? createSwapQuotesV3Url({ address, currency, formState: requestState }) : null;
  const stream = useEventSource<Quote2[] | { data?: Quote2[] }>(`${pathname}:${url}`, url, { enabled });
  const rawQuotes = Array.isArray(stream.value) ? stream.value : stream.value?.data ?? null;
  const quotes = filterQuotesByIntentCapability(rawQuotes, allowIntents);
  const quotesQuery: QuotesData<Quote2> = { quotes, isLoading: stream.isLoading, done: stream.done, error: stream.error, refetch: () => undefined };
  return { quote: selectSwapQuote({ quotes, userQuoteId }), quotesQuery, setUserQuoteId, resolvedInputAmount };
}
