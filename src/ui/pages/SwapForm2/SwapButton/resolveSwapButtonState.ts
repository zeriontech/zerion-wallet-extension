import { isExecutableQuote, type Quote2 } from 'src/shared/types/Quote';
import type { QuotesData } from 'src/ui/shared/requests/useQuotes';
import type { ButtonState } from 'src/ui/components/HoldToSignButton';
import type { SwapFormState2 } from '../types';
import { ADD_WALLET_PATH, isNoWalletQuote } from '../shared/isNoWalletQuote';

type Common = { quote: Quote2 | null; formState: SwapFormState2; state: ButtonState; simulated: boolean; isCrossEcosystem: boolean; receiverEcosystemMismatch: boolean };

export function resolveLabel(input: Common & { quotesQuery: QuotesData<Quote2>; isCrossChain: boolean }): string {
  const { formState, quote } = input;
  if (input.state === 'simulating') return 'Verifying Transaction';
  if (input.simulated) return 'Confirm Swap';
  if (!formState.outputFungibleId) return 'Select Token';
  if (!formState.inputAmount || Number(formState.inputAmount) === 0) return 'Enter an Amount';
  if (input.isCrossEcosystem && !formState.to) return 'Enter Recipient Address';
  if (input.isCrossEcosystem && input.receiverEcosystemMismatch) return 'Unable to Swap';
  if (isNoWalletQuote(quote)) return 'Add wallet';
  if (quote?.error || input.quotesQuery.error) return 'Unable to Swap';
  if (input.quotesQuery.isLoading && !quote) return 'Getting quote';
  return formState.to ? (input.isCrossChain ? 'Bridge & Send Now' : 'Send Now') : input.isCrossChain ? 'Bridge Now' : 'Swap Now';
}

export function isDisabled(input: Common & { signing: boolean }): boolean {
  const state = input.formState;
  if (input.signing || input.state === 'simulating') return true;
  if (input.simulated) return false;
  if (!state.outputFungibleId || !state.inputAmount || Number(state.inputAmount) === 0) return true;
  if (input.isCrossEcosystem && (!state.to || input.receiverEcosystemMismatch)) return true;
  return !input.quote || (!isNoWalletQuote(input.quote) && !isExecutableQuote(input.quote));
}

export const resolveLinkTarget = (quote: Quote2 | null): string | null => isNoWalletQuote(quote) ? ADD_WALLET_PATH : null;
