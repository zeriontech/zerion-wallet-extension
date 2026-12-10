import BigNumber from 'bignumber.js';
import { isIntentQuote, type Quote2 } from 'src/shared/types/Quote';
import type { TransactionPrepareError } from 'src/modules/zerion-api/types/TransactionPrepareError';
import type { QuotesData } from 'src/ui/shared/requests/useQuotes';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { SwapFormState2 } from '../types';
import { isNoWalletQuote } from '../shared/isNoWalletQuote';
import { pickHighestNonGray, readSimulationStatus, readSimulationWarnings, severityToVariant } from 'src/ui/components/PreSignWarning/simulationWarningHelpers';
import type { ResolvedTransactionWarning, SimulationResult, WarningContent, WarningVariant } from 'src/ui/components/PreSignWarning/simulationWarningHelpers';

export type { ResolvedTransactionWarning, SimulationResult, WarningContent, WarningVariant };

type Transfer = { direction: 'in' | 'out'; amount: { quantity: string } | null; fungible: { id: string } | null };

function simulatedOutput(result: SimulationResult, fungibleId: string | undefined) {
  if (!result?.data) return { quantity: null, matches: 0, inspectable: false };
  const action = (result.data as { action?: { content?: { transfers?: Transfer[] | null } | null } | null }).action;
  const transfers = action?.content?.transfers;
  if (!transfers?.length) return { quantity: null, matches: 0, inspectable: false };
  const matching = fungibleId ? transfers.filter(({ direction, fungible }) => direction === 'in' && fungible?.id === fungibleId) : [];
  return {
    quantity: matching.length ? matching.reduce((sum, item) => item.amount ? sum.plus(item.amount.quantity) : sum, new BigNumber(0)) : null,
    matches: matching.length,
    inspectable: true,
  };
}

export function getQuotesErrorFallback(status: number): { title: string; description: string } {
  if (status === 400) return { title: 'Incorrect trade parameters', description: 'Check the tokens and amount, then try again.' };
  if (status === 404) return { title: 'No providers available', description: 'This pair can’t be swapped right now.' };
  if (status === 500 || status === 503) return { title: 'Service unavailable', description: 'Quotes are temporarily unavailable. Try again later.' };
  return { title: 'Unable to fetch quotes', description: 'Something went wrong. Try again later.' };
}

function quoteError(error: TransactionPrepareError): WarningContent {
  if (error.code === 1) return { variant: 'warning', title: 'Insufficient balance', description: 'Input asset balance is not enough' };
  if (error.code === 2) return { variant: 'warning', title: 'Insufficient gas balance', description: 'Base asset balance is not enough to cover network fee' };
  if (error.code === 4) return { variant: 'neutral', title: 'Error', description: 'Trading is not allowed in your country' };
  return { variant: 'neutral', title: 'Error', description: error.message };
}

function formWarning(quote: Quote2 | null, query: QuotesData<Quote2>, form: SwapFormState2, input: NetworkInfo | null | undefined, output: NetworkInfo | null | undefined): WarningContent | null {
  if (!form.inputAmount || Number(form.inputAmount) === 0) return null;
  const sameChain = Boolean(form.inputChain) && form.inputChain === form.outputChain;
  if (input && output && !sameChain) {
    const unsupported = !input.flags.supportsBridging ? input : !output.flags.supportsBridging ? output : null;
    if (unsupported) return { variant: 'warning', title: `${unsupported.name} doesn’t support bridging`, description: `Cross-chain swaps between ${input.name} and ${output.name} aren’t available. Pick another network or swap within the same network.` };
  }
  if (input && output && sameChain && !input.flags.supportsTrading) return { variant: 'warning', title: `${input.name} doesn’t support trading`, description: `Tokens on ${input.name} can’t be swapped within the same network. Try bridging to a network that supports trading.` };
  if (isNoWalletQuote(quote)) return null;
  if (quote?.error) return quoteError(quote.error as TransactionPrepareError);
  if (query.error && !query.isLoading) {
    const fallback = getQuotesErrorFallback(query.error.status);
    const details = query.error.details;
    return details?.detail
      ? { variant: 'warning', title: details.title ?? fallback.title, description: details.detail, dapp: { name: details.dappName, url: details.dappUrl } }
      : { variant: 'warning', ...fallback };
  }
  if (form.inputFungibleId && form.outputFungibleId && !query.isLoading && query.done && !query.quotes?.length) return { variant: 'warning', title: 'No providers available', description: 'This pair can’t be swapped right now.' };
  return null;
}

export function resolveTransactionWarning({ quote, quotesQuery, formState, simulationResult, inputNetwork, outputNetwork, priceImpactNeedsConfirmation }: {
  quote: Quote2 | null;
  quotesQuery: QuotesData<Quote2>;
  formState: SwapFormState2;
  simulationResult: SimulationResult;
  inputNetwork: NetworkInfo | null | undefined;
  outputNetwork: NetworkInfo | null | undefined;
  priceImpactNeedsConfirmation: boolean;
}): ResolvedTransactionWarning {
  const warnings = readSimulationWarnings(simulationResult);
  const output = simulatedOutput(simulationResult, formState.outputFungibleId);
  const crossChain = Boolean(formState.inputChain && formState.outputChain && formState.inputChain !== formState.outputChain);
  const intent = quote != null && isIntentQuote(quote);
  const missingEvidence = simulationResult != null && Boolean(formState.outputFungibleId) && (
    (!output.inspectable && !intent) || (output.inspectable && output.matches === 0 && !crossChain) || output.matches > 1
  );
  const unverified = warnings.some(({ severity }) => severity === 'Gray') || missingEvidence;
  const severe = pickHighestNonGray(warnings);
  if (severe) return { warning: { variant: severityToVariant(severe.severity), title: severe.title, description: severe.description || undefined }, unverified, blocksAutoSign: true, dangerTitle: 'Proceed Anyway' };
  if (readSimulationStatus(simulationResult) === 'failed') return { warning: { variant: 'error', title: 'Transaction will fail', description: 'The simulation reverted. Submitting this transaction will likely fail and waste gas.' }, unverified, blocksAutoSign: true, dangerTitle: 'Proceed Anyway' };
  if (quote && output.matches === 1 && output.quantity) {
    const expected = new BigNumber(quote.outputAmount.quantity ?? 0);
    const threshold = Math.max(0.01, (quote.finalSlippage ?? 0) / 100);
    if (expected.gt(0) && output.quantity.minus(expected).abs().div(expected).gt(threshold)) {
      const description = quote.finalSlippage == null
        ? 'The simulated result doesn’t match the quoted output. You may receive a different amount than shown.'
        : `The difference between the simulated and quoted output exceeds the ${quote.finalSlippage}% slippage tolerance.`;
      return { warning: { variant: 'error', title: 'Output amount mismatch', description }, unverified, blocksAutoSign: true, dangerTitle: 'Proceed Anyway' };
    }
  }
  return {
    warning: formWarning(quote, quotesQuery, formState, inputNetwork, outputNetwork),
    unverified,
    blocksAutoSign: unverified || priceImpactNeedsConfirmation,
    dangerTitle: priceImpactNeedsConfirmation && !isNoWalletQuote(quote) ? 'Proceed Anyway' : null,
  };
}
