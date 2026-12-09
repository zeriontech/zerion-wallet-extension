import type { Quote2 } from 'src/shared/types/Quote';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import { isSimulationCurrent, type SimulationSnapshot } from './simulationSnapshot';

function makeQuote(id: string): Quote2 {
  return { contractMetadata: { id } } as unknown as Quote2;
}

function makeTransactions(nonce: string): MultichainTransaction[] {
  return [{ evm: { nonce } }] as unknown as MultichainTransaction[];
}

const quote = makeQuote('test-provider');
const transactions = makeTransactions('0x0');
const snapshot: SimulationSnapshot = {
  quote,
  transactions,
  result: { data: { action: null, warnings: [] } },
};

describe('isSimulationCurrent', () => {
  it('is true only for the exact quote and transactions that were simulated', () => {
    expect(isSimulationCurrent(snapshot, { quote, transactions })).toBe(true);
  });

  it('is false before any simulation completed', () => {
    expect(isSimulationCurrent(null, { quote, transactions })).toBe(false);
  });

  it('is false when the quote was replaced, even by the same provider', () => {
    // A 20s refetch returns the same provider id but a new quote object.
    const refreshed = makeQuote('test-provider');
    expect(isSimulationCurrent(snapshot, { quote: refreshed, transactions })).toBe(false);
  });

  it('is false when the quote is gone', () => {
    expect(isSimulationCurrent(snapshot, { quote: null, transactions })).toBe(false);
  });

  it('is false when the transactions changed, e.g. gas prices or fee speed', () => {
    const rebuilt = makeTransactions('0x1');
    expect(isSimulationCurrent(snapshot, { quote, transactions: rebuilt })).toBe(false);
  });
});
