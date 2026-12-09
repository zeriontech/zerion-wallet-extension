import BigNumber from 'bignumber.js';
import type { Quote2 } from 'src/shared/types/Quote';
import { isIntentQuote } from 'src/shared/types/Quote';
import type { TransactionPrepareError } from 'src/modules/zerion-api/types/TransactionPrepareError';
import type { QuotesData } from 'src/ui/shared/requests/useQuotes';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { SwapFormState2 } from '../types';
import { isNoWalletQuote } from '../shared/isNoWalletQuote';
import {
  pickHighestNonGray,
  readSimulationStatus,
  readSimulationWarnings,
  severityToVariant,
} from 'src/ui/components/PreSignWarning/simulationWarningHelpers';
import type {
  ResolvedTransactionWarning,
  SimulationResult,
  UnverifiedReason,
  WarningContent,
  WarningVariant,
} from 'src/ui/components/PreSignWarning/simulationWarningHelpers';

export type {
  ResolvedTransactionWarning,
  SimulationResult,
  UnverifiedReason,
  WarningContent,
  WarningVariant,
};

interface SimulatedOutput {
  /**
   * Sum of the incoming transfers of the output fungible. `null` when the
   * simulation has no such transfer, so the received output can't be checked.
   */
  actualQuantity: BigNumber | null;
  /** True when the simulation returned an interpreted action. */
  hasAction: boolean;
}

function readSimulatedOutput(
  result: SimulationResult,
  outputFungibleId: string | undefined,
): SimulatedOutput {
  if (!result || !('data' in result) || !result.data) {
    return { actualQuantity: null, hasAction: false };
  }
  // Both response variants carry a typed `action: AddressAction | null`.
  const action = result.data.action;
  if (!action) {
    return { actualQuantity: null, hasAction: false };
  }
  const transfers = action.content?.transfers;
  if (!transfers || transfers.length === 0 || !outputFungibleId) {
    return { actualQuantity: null, hasAction: true };
  }
  const incoming = transfers.filter(
    (t) => t.direction === 'in' && t.fungible != null && t.fungible.id === outputFungibleId,
  );
  if (incoming.length === 0) {
    return { actualQuantity: null, hasAction: true };
  }
  // Several legs of the same token (e.g. aggregated routes) count together.
  const sum = incoming.reduce((acc, t) => {
    if (!t.amount) return acc;
    return acc.plus(new BigNumber(t.amount.quantity));
  }, new BigNumber(0));
  return { actualQuantity: sum, hasAction: true };
}

/**
 * Our own wording for a failed quotes request, used for whatever part the
 * backend didn't author itself. Chosen by the response status.
 */
export function getQuotesErrorFallback(status: number): {
  title: string;
  description: string;
} {
  if (status === 400) {
    return {
      title: 'Incorrect trade parameters',
      description: 'Check the tokens and amount, then try again.',
    };
  }
  if (status === 404) {
    return {
      title: 'No providers available',
      description: 'This pair can’t be swapped right now.',
    };
  }
  if (status === 500 || status === 503) {
    return {
      title: 'Service unavailable',
      description: 'Quotes are temporarily unavailable. Try again later.',
    };
  }
  return {
    title: 'Unable to fetch quotes',
    description: 'Something went wrong. Try again later.',
  };
}

function resolveQuoteErrorWarning(error: TransactionPrepareError): WarningContent {
  switch (error.code) {
    case 1:
      return {
        variant: 'warning',
        title: 'Insufficient balance',
        description: 'Input asset balance is not enough',
      };
    case 2:
      return {
        variant: 'warning',
        title: 'Insufficient gas balance',
        description: 'Base asset balance is not enough to cover network fee',
      };
    case 4:
      return {
        variant: 'neutral',
        title: 'Error',
        description: 'Trading is not allowed in your country',
      };
    default:
      return { variant: 'neutral', title: 'Error', description: error.message };
  }
}

function resolveFormStateWarning({
  quote,
  quotesQuery,
  formState,
  inputNetwork,
  outputNetwork,
}: {
  quote: Quote2 | null;
  quotesQuery: QuotesData<Quote2>;
  formState: SwapFormState2;
  inputNetwork: NetworkInfo | null | undefined;
  outputNetwork: NetworkInfo | null | undefined;
}): WarningContent | null {
  if (!formState.inputAmount || Number(formState.inputAmount) === 0) {
    return null;
  }

  const sameChain = Boolean(formState.inputChain) && formState.inputChain === formState.outputChain;

  if (inputNetwork && outputNetwork && !sameChain) {
    const unsupported = !inputNetwork.flags.supportsBridging
      ? inputNetwork
      : !outputNetwork.flags.supportsBridging
        ? outputNetwork
        : null;
    if (unsupported) {
      return {
        variant: 'warning',
        title: `${unsupported.name} doesn’t support bridging`,
        description: `Cross-chain swaps between ${inputNetwork.name} and ${outputNetwork.name} aren’t available. Pick another network or swap within the same network.`,
      };
    }
  }

  if (inputNetwork && outputNetwork && sameChain && !inputNetwork.flags.supportsTrading) {
    return {
      variant: 'warning',
      title: `${inputNetwork.name} doesn’t support trading`,
      description: `Tokens on ${inputNetwork.name} can’t be swapped within the same network. Try bridging to a network that supports trading.`,
    };
  }

  if (isNoWalletQuote(quote)) {
    return null;
  }

  if (quote?.error) {
    return resolveQuoteErrorWarning(quote.error);
  }

  if (quotesQuery.error && !quotesQuery.isLoading) {
    const { status, details } = quotesQuery.error;
    const fallback = getQuotesErrorFallback(status);
    return {
      variant: 'warning',
      title: details?.title ?? fallback.title,
      ...(details?.detail
        ? {
            description: details.detail,
            dapp: { name: details.dappName, url: details.dappUrl },
          }
        : { description: fallback.description }),
    };
  }

  const shouldHaveQuotes = Boolean(
    formState.inputAmount && formState.inputFungibleId && formState.outputFungibleId,
  );
  if (
    shouldHaveQuotes &&
    !quotesQuery.isLoading &&
    quotesQuery.done &&
    (!quotesQuery.quotes || quotesQuery.quotes.length === 0)
  ) {
    return {
      variant: 'warning',
      title: 'No providers available',
      description: 'This pair can’t be swapped right now.',
    };
  }

  return null;
}

/**
 * Resolves the unified pre-sign warning state for the swap flow.
 *
 * Single source of truth for three coupled UI concerns:
 *   1. Which (if any) <TransactionWarning /> card to render.
 *   2. Whether <UnverifiedWarning /> should render (extends today's `isUnverified`).
 *   3. Whether to block auto-sign and show 'Proceed Anyway' on <SwapButton />.
 *
 * Priority order (only one card may show):
 *   1. API severity warnings (Red > Orange > Yellow)
 *   2. simulation status === 'failed'
 *   3. Output mismatch: the simulated output is below `minimumOutputAmount`
 *   4. Existing form-state warnings (insufficient balance, no providers, etc.)
 *   5. Price impact (no card here; <PriceImpactWarning /> renders it)
 *
 * Price impact is known before simulation. It never replaces a card from
 * 1–4; it only supplies the danger title when none of 1–3 applies and blocks auto-sign.
 *
 * `unverified` is true only for a verdict about the check itself, matching
 * iOS: the chain doesn't support simulations, a Gray severity, or a
 * simulation that returned no interpreted action. A missing or multiple
 * output transfer only makes the output check not checkable; it is not a
 * verdict.
 *
 * See `GLOSSARY.md` → **Output mismatch**, **Unverified transaction**.
 */
export function resolveTransactionWarning({
  quote,
  quotesQuery,
  formState,
  simulationResult,
  inputNetwork,
  outputNetwork,
  priceImpactNeedsConfirmation,
}: {
  quote: Quote2 | null;
  quotesQuery: QuotesData<Quote2>;
  formState: SwapFormState2;
  simulationResult: SimulationResult;
  inputNetwork: NetworkInfo | null | undefined;
  outputNetwork: NetworkInfo | null | undefined;
  /**
   * Price impact that the user must explicitly accept: input price unknown,
   * impact not computable, or a medium/high loss. Known before simulation.
   */
  priceImpactNeedsConfirmation: boolean;
}): ResolvedTransactionWarning {
  const warnings = readSimulationWarnings(simulationResult);
  const status = readSimulationStatus(simulationResult);

  const sameChain =
    Boolean(formState.inputChain) &&
    Boolean(formState.outputChain) &&
    formState.inputChain === formState.outputChain;
  // simulate-signature may return no interpreted action for a valid intent; that alone is not "unverified".
  const intentQuote = quote != null && isIntentQuote(quote);
  const simulatedOutput =
    simulationResult != null && formState.outputFungibleId
      ? readSimulatedOutput(simulationResult, formState.outputFungibleId)
      : null;

  // --- Unverified detection (parallel to <UnverifiedWarning />) ---
  // The verdict is about the check, not about what the check found: a chain
  // without simulation support, a Gray severity, or a supported chain whose
  // simulation returned no interpreted action. A missing or multiple output
  // transfer is not a verdict; it only makes the output check not checkable.
  const hasGraySeverity = warnings.some((w) => w.severity === 'Gray');
  let unverifiedReason: UnverifiedReason | null = null;
  if (inputNetwork && !inputNetwork.flags.supportsSimulations) {
    unverifiedReason = 'unsupported-network';
  } else if (hasGraySeverity) {
    unverifiedReason = 'unsupported-network';
  } else if (
    simulatedOutput &&
    !simulatedOutput.hasAction &&
    !intentQuote &&
    pickHighestNonGray(warnings) == null
  ) {
    unverifiedReason = 'simulation-incomplete';
  }

  const unverified = unverifiedReason != null;

  // --- TransactionWarning resolution, in priority order ---

  // 1. API severity warnings (Red > Orange > Yellow); first-in-array tiebreak.
  const topSeverity = pickHighestNonGray(warnings);
  if (topSeverity) {
    return {
      warning: {
        variant: severityToVariant(topSeverity.severity),
        title: topSeverity.title,
        description: topSeverity.description || undefined,
      },
      unverified,
      unverifiedReason,
      blocksAutoSign: true,
      dangerTitle: 'Proceed Anyway',
    };
  }

  // 2. simulation status === 'failed'
  if (status === 'failed') {
    return {
      warning: {
        variant: 'error',
        title: 'Transaction will fail',
        description:
          'The simulation reverted. Submitting this transaction will likely fail and waste gas.',
      },
      unverified,
      unverifiedReason,
      blocksAutoSign: true,
      dangerTitle: 'Proceed Anyway',
    };
  }

  // 3. Output below the guaranteed minimum. iOS and Android both compare the
  //    summed simulated incoming amount against `minimumOutputAmount` — the
  //    quote's floor, not its expected `outputAmount` — and warn only on a
  //    strict `<`, so an exact-wei fill is fine. Same-chain only: a
  //    cross-chain swap receives the output on the destination chain.
  const minimumQuantity = quote?.minimumOutputAmount?.quantity;
  if (sameChain && simulatedOutput?.actualQuantity != null && minimumQuantity) {
    if (simulatedOutput.actualQuantity.lt(new BigNumber(minimumQuantity))) {
      return {
        warning: {
          variant: 'error',
          title: 'Output amount mismatch',
          description:
            'The simulated output is below the guaranteed minimum quoted for this swap. You may receive less than the quote promises.',
        },
        unverified,
        unverifiedReason,
        blocksAutoSign: true,
        dangerTitle: 'Proceed Anyway',
      };
    }
  }

  // 4. Existing form-state-derived warnings (informational; gating handled
  //    elsewhere via SwapButton's disabled state).
  const formStateWarning = resolveFormStateWarning({
    quote,
    quotesQuery,
    formState,
    inputNetwork,
    outputNetwork,
  });

  return {
    warning: formStateWarning,
    unverified,
    unverifiedReason,
    // Form-state warnings don't block auto-sign — the button is already
    // disabled by quote.error / missing quote / etc. Unverified and price
    // impact do: the user confirms after seeing the simulation outcome.
    blocksAutoSign: unverified || priceImpactNeedsConfirmation,
    dangerTitle: priceImpactNeedsConfirmation && !isNoWalletQuote(quote) ? 'Proceed Anyway' : null,
  };
}
