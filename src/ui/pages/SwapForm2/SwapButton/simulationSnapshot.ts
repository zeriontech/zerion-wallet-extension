import type { Quote2 } from 'src/shared/types/Quote';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import type { SimulationResult } from './simulateSwapQuote';

/**
 * A completed security simulation tied to the exact inputs it was run on.
 *
 * Identity is by reference, not by quote fields:
 * - every quotes refetch (`useQuotesV2.mergeResponse`) produces new quote
 *   objects even when the provider returns the same data, and
 * - `buildSimulationTransactions` returns a new array whenever the quote,
 *   the fee configuration or the polled gas prices change.
 *
 * So a snapshot can only match the inputs it was actually simulated against;
 * a quote refresh (timed or after `QuoteExpiredError`) always invalidates it.
 */
export type SimulationSnapshot = {
  quote: Quote2;
  transactions: MultichainTransaction[];
  result: SimulationResult;
};

/**
 * True only when `snapshot` was produced by simulating exactly `quote` and
 * `transactions`. Anything else — a refreshed quote, new gas parameters — is
 * a mismatch and must not be signed or shown as a verdict.
 */
export function isSimulationCurrent(
  snapshot: SimulationSnapshot | null,
  {
    quote,
    transactions,
  }: {
    quote: Quote2 | null;
    transactions: MultichainTransaction[];
  },
): boolean {
  return (
    snapshot != null &&
    quote != null &&
    snapshot.quote === quote &&
    snapshot.transactions === transactions
  );
}
