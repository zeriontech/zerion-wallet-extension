import type { Quote2 } from 'src/shared/types/Quote';
import type { QuotesData } from 'src/ui/shared/requests/useQuotes';
import type { SwapFormState2 } from '../types';
import { isDisabled, resolveLabel, resolveLinkTarget } from './resolveSwapButtonState';

const formState: SwapFormState2 = {
  inputChain: 'ethereum',
  inputFungibleId: 'eth',
  outputChain: 'ethereum',
  outputFungibleId: 'usdc',
  inputAmount: '1',
};

const quotesQuery = {
  done: true,
  isLoading: false,
  quotes: [],
  error: null,
} as unknown as QuotesData<Quote2>;

function makeQuote(error: { code: number; message: string; hint: number | null }): Quote2 {
  return {
    outputAmount: { currency: 'usd', quantity: '100', value: null, usdValue: null },
    transactionSwap: null,
    error,
  } as unknown as Quote2;
}

function makeExecutableQuote(): Quote2 {
  return {
    outputAmount: { currency: 'usd', quantity: '100', value: null, usdValue: null },
    transactionSwap: { id: 'transaction' },
    error: null,
  } as unknown as Quote2;
}

function isDisabledFor(quote: Quote2 | null) {
  return isDisabled({
    formState,
    quote,
    state: 'idle',
    signing: false,
    isCrossEcosystem: false,
    receiverEcosystemMismatch: false,
  });
}

function resolveButton(quote: Quote2) {
  return {
    label: resolveLabel({
      formState,
      quote,
      quotesQuery,
      state: 'idle',
      simulated: false,
      isCrossEcosystem: false,
      receiverEcosystemMismatch: false,
      isCrossChain: false,
    }),
    disabled: isDisabledFor(quote),
    linkTarget: resolveLinkTarget(quote),
  };
}

describe('SwapButton label and disabled state', () => {
  it('code 3 (no wallet) → enabled "Add wallet" linking to /get-started', () => {
    const quote = makeQuote({
      code: 3,
      message: 'No wallet was provided for this trade',
      hint: 2,
    });
    expect(resolveButton(quote)).toEqual({
      label: 'Add wallet',
      disabled: false,
      linkTarget: '/get-started',
    });
  });

  it('code 1 (insufficient balance) → disabled "Unable to Swap" with no link', () => {
    const quote = makeQuote({ code: 1, message: 'Need more ETH', hint: 1 });
    expect(resolveButton(quote)).toEqual({
      label: 'Unable to Swap',
      disabled: true,
      linkTarget: null,
    });
  });

  it('code 4 (geo-blocked) → disabled "Unable to Swap" with no link', () => {
    const quote = makeQuote({
      code: 4,
      message: 'Trading is not allowed in your country',
      hint: 0,
    });
    expect(resolveButton(quote)).toEqual({
      label: 'Unable to Swap',
      disabled: true,
      linkTarget: null,
    });
  });

  it('an executable quote without an error → enabled "Swap Now"', () => {
    expect(resolveButton(makeExecutableQuote())).toEqual({
      label: 'Swap Now',
      disabled: false,
      linkTarget: null,
    });
  });
});

describe('SwapButton after a completed simulation', () => {
  function labelFor(quote: Quote2 | null) {
    return resolveLabel({
      formState,
      quote,
      quotesQuery,
      state: 'idle',
      simulated: true,
      isCrossEcosystem: false,
      receiverEcosystemMismatch: false,
      isCrossChain: false,
    });
  }

  it('an executable quote → enabled "Confirm Swap"', () => {
    const quote = makeExecutableQuote();
    expect(labelFor(quote)).toBe('Confirm Swap');
    expect(isDisabledFor(quote)).toBe(false);
  });

  it('a replaced/absent quote → disabled, never enabled by `simulated`', () => {
    expect(isDisabledFor(null)).toBe(true);
  });

  it('a quote that became an error → disabled "Unable to Swap"', () => {
    const quote = makeQuote({ code: 1, message: 'Need more ETH', hint: 1 });
    expect(labelFor(quote)).toBe('Unable to Swap');
    expect(isDisabledFor(quote)).toBe(true);
  });

  it('a non-executable quote → disabled', () => {
    const quote = {
      outputAmount: { currency: 'usd', quantity: '100', value: null, usdValue: null },
      transactionApprove: null,
      transactionSwap: null,
      intentSwap: null,
      quoteId: '',
      error: null,
    } as unknown as Quote2;
    expect(isDisabledFor(quote)).toBe(true);
  });
});
