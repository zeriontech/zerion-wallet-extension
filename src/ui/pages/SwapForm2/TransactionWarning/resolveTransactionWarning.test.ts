import type { Quote2 } from 'src/shared/types/Quote';
import type { QuotesData } from 'src/ui/shared/requests/useQuotes';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type {
  InterpretResponse,
  Warning as SimulationWarning,
} from 'src/modules/zerion-api/requests/wallet-simulate-transaction';
import { QuotesError } from 'src/ui/shared/requests/QuotesError';
import type { SwapFormState2 } from '../types';
import { resolveTransactionWarning, type SimulationResult } from './resolveTransactionWarning';

// ---- Test fixtures (only the fields the resolver reads) ----

const baseFormState: SwapFormState2 = {
  inputChain: 'ethereum',
  inputFungibleId: 'eth',
  outputChain: 'ethereum',
  outputFungibleId: 'usdc',
  inputAmount: '1',
};

function makeQuote(
  outputQuantity: string,
  options?: { minimumOutputQuantity?: string; finalSlippage?: number | null },
): Quote2 {
  return {
    outputAmount: {
      currency: 'usd',
      quantity: outputQuantity,
      value: null,
      usdValue: null,
    },
    minimumOutputAmount: {
      currency: 'usd',
      quantity: options?.minimumOutputQuantity ?? outputQuantity,
      value: null,
      usdValue: null,
    },
    contractMetadata: {
      id: 'test-provider',
      name: 'Test',
      iconUrl: '',
      explorer: null,
    },
    finalSlippage: options?.finalSlippage ?? null,
  } as unknown as Quote2;
}

function makeQuotesQuery(quotes: Quote2[]): QuotesData<Quote2> {
  return {
    done: true,
    isLoading: false,
    quotes,
    error: null,
  } as unknown as QuotesData<Quote2>;
}

function makeFailedQuotesQuery(error: QuotesError): QuotesData<Quote2> {
  return {
    done: true,
    isLoading: false,
    quotes: null,
    error,
  } as unknown as QuotesData<Quote2>;
}

// Default fixture: a populated quotes query so the "No providers available"
// form-state warning doesn't fire by default.
const idleQuotesQuery: QuotesData<Quote2> = makeQuotesQuery([makeQuote('100')]);

const ethereum: NetworkInfo = {
  id: 'ethereum',
  name: 'Ethereum',
  flags: {
    supportsTrading: true,
    supportsBridging: true,
    supportsSimulations: true,
  },
} as unknown as NetworkInfo;

function makeSimulation({
  warnings = [],
  status,
  outgoingFungibleId,
  incoming,
}: {
  warnings?: SimulationWarning[];
  status?: 'confirmed' | 'failed' | 'pending' | 'dropped';
  outgoingFungibleId?: string;
  incoming?: Array<{ fungibleId: string; quantity: string }>;
} = {}): SimulationResult {
  return {
    data: {
      action:
        status == null && incoming == null
          ? null
          : ({
              status: status ?? 'confirmed',
              content: {
                transfers: [
                  ...(outgoingFungibleId
                    ? [
                        {
                          direction: 'out',
                          amount: { quantity: '1' },
                          fungible: { id: outgoingFungibleId },
                        },
                      ]
                    : []),
                  ...(incoming ?? []).map((t) => ({
                    direction: 'in',
                    amount: { quantity: t.quantity },
                    fungible: { id: t.fungibleId },
                  })),
                ],
              },
            } as unknown as InterpretResponse['data']['action']),
      warnings,
    },
  } as unknown as InterpretResponse;
}

const baseInputs = {
  quote: makeQuote('100'),
  quotesQuery: idleQuotesQuery,
  formState: baseFormState,
  inputNetwork: ethereum,
  outputNetwork: ethereum,
  priceImpactNeedsConfirmation: false,
};

// ---- Tests ----

describe('resolveTransactionWarning', () => {
  describe('no simulation yet', () => {
    it('returns no warning when nothing is wrong', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: null,
      });
      expect(r.warning).toBeNull();
      expect(r.unverified).toBe(false);
      expect(r.blocksAutoSign).toBe(false);
      expect(r.dangerTitle).toBeNull();
    });
  });

  describe('priority: API severity wins over status=failed and over output mismatch', () => {
    it('Yellow severity beats status=failed', () => {
      const sim = makeSimulation({
        warnings: [
          {
            severity: 'Yellow',
            title: 'Risky approval',
            description: 'Be careful',
            details: '',
          },
        ],
        status: 'failed',
        incoming: [{ fungibleId: 'usdc', quantity: '50' }], // also a mismatch
      });
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: sim,
      });
      expect(r.warning).toEqual({
        variant: 'warning',
        title: 'Risky approval',
        description: 'Be careful',
      });
      expect(r.blocksAutoSign).toBe(true);
      expect(r.dangerTitle).toBe('Proceed Anyway');
    });

    it('Red severity wins over Yellow within warnings[]', () => {
      const sim = makeSimulation({
        warnings: [
          { severity: 'Yellow', title: 'Mild', description: '', details: '' },
          { severity: 'Red', title: 'Critical', description: 'd', details: '' },
        ],
      });
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: sim,
      });
      expect(r.warning?.title).toBe('Critical');
      expect(r.warning?.variant).toBe('error');
    });

    it('Orange maps to error variant (treated as Red)', () => {
      const sim = makeSimulation({
        warnings: [
          {
            severity: 'Orange',
            title: 'Heads up',
            description: '',
            details: '',
          },
        ],
      });
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: sim,
      });
      expect(r.warning?.variant).toBe('error');
    });

    it('first-in-array tiebreak between equal severities', () => {
      const sim = makeSimulation({
        warnings: [
          { severity: 'Red', title: 'First', description: '', details: '' },
          { severity: 'Red', title: 'Second', description: '', details: '' },
        ],
      });
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: sim,
      });
      expect(r.warning?.title).toBe('First');
    });
  });

  describe('status === failed', () => {
    it('shows the failed copy when no severity warnings present', () => {
      const sim = makeSimulation({
        status: 'failed',
        incoming: [{ fungibleId: 'usdc', quantity: '100' }],
      });
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: sim,
      });
      expect(r.warning?.title).toBe('Transaction will fail');
      expect(r.warning?.variant).toBe('error');
      expect(r.blocksAutoSign).toBe(true);
      expect(r.dangerTitle).toBe('Proceed Anyway');
    });

    it('outranks output mismatch', () => {
      const sim = makeSimulation({
        status: 'failed',
        incoming: [{ fungibleId: 'usdc', quantity: '50' }],
      });
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: sim,
      });
      expect(r.warning?.title).toBe('Transaction will fail');
    });
  });

  describe('output mismatch (simulated output below the guaranteed minimum)', () => {
    function mismatchInputs({
      outputQuantity = '100',
      minimumOutputQuantity = '100',
      simulatedQuantities,
      outputChain = 'ethereum',
    }: {
      outputQuantity?: string;
      minimumOutputQuantity?: string;
      simulatedQuantities: string[];
      outputChain?: string;
    }) {
      return {
        ...baseInputs,
        quote: makeQuote(outputQuantity, { minimumOutputQuantity }),
        formState: { ...baseFormState, outputChain },
        simulationResult: makeSimulation({
          status: 'confirmed',
          incoming: simulatedQuantities.map((quantity) => ({
            fungibleId: 'usdc',
            quantity,
          })),
        }),
      };
    }

    it('simulated output exactly equal to the minimum → no warning (wei-exact)', () => {
      const r = resolveTransactionWarning(mismatchInputs({ simulatedQuantities: ['100'] }));
      expect(r.warning).toBeNull();
      expect(r.blocksAutoSign).toBe(false);
    });

    it('simulated output one wei below the minimum → warns', () => {
      const r = resolveTransactionWarning(
        mismatchInputs({
          outputQuantity: '100.000000000000000001',
          minimumOutputQuantity: '100.000000000000000001',
          simulatedQuantities: ['100.000000000000000000'],
        }),
      );
      expect(r.warning?.title).toBe('Output amount mismatch');
      expect(r.warning?.variant).toBe('error');
      expect(r.blocksAutoSign).toBe(true);
      expect(r.dangerTitle).toBe('Proceed Anyway');
    });

    it('above the minimum but below the expected output → no warning', () => {
      // Expected 100, guaranteed minimum 99.5, simulated 99.8.
      const r = resolveTransactionWarning(
        mismatchInputs({
          outputQuantity: '100',
          minimumOutputQuantity: '99.5',
          simulatedQuantities: ['99.8'],
        }),
      );
      expect(r.warning).toBeNull();
    });

    it('the expected outputAmount is never the threshold', () => {
      // Expected 100, minimum 90, simulated 95: 5% below expected, still fine.
      const r = resolveTransactionWarning(
        mismatchInputs({
          outputQuantity: '100',
          minimumOutputQuantity: '90',
          simulatedQuantities: ['95'],
        }),
      );
      expect(r.warning).toBeNull();
    });

    it('cross-chain swaps are not checked', () => {
      const r = resolveTransactionWarning(
        mismatchInputs({
          simulatedQuantities: ['50'],
          outputChain: 'arbitrum',
        }),
      );
      expect(r.warning).toBeNull();
      expect(r.unverified).toBe(false);
    });

    it('sums multiple incoming transfers of the output token', () => {
      const r = resolveTransactionWarning(mismatchInputs({ simulatedQuantities: ['40', '60'] }));
      expect(r.warning).toBeNull();
      expect(r.unverified).toBe(false);
    });

    it('sums multiple incoming transfers before comparing to the minimum', () => {
      const r = resolveTransactionWarning(mismatchInputs({ simulatedQuantities: ['40', '59'] }));
      expect(r.warning?.title).toBe('Output amount mismatch');
    });

    it('no matching incoming transfer → not checkable, no warning', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: makeSimulation({
          status: 'confirmed',
          incoming: [{ fungibleId: 'dai', quantity: '100' }],
        }),
      });
      expect(r.warning).toBeNull();
      expect(r.unverified).toBe(false);
    });

    it('an action without transfers → not checkable, no warning', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: makeSimulation({ status: 'confirmed', incoming: [] }),
      });
      expect(r.warning).toBeNull();
      expect(r.unverified).toBe(false);
    });

    function makeIntentQuote(outputQuantity: string, minimumOutputQuantity: string): Quote2 {
      return {
        ...makeQuote(outputQuantity, { minimumOutputQuantity }),
        quoteId: 'q-1',
        transactionSwap: null,
        intentSwap: {
          evm: { types: {}, primaryType: 'Order', domain: {}, message: {} },
          solana: null,
        },
      } as unknown as Quote2;
    }

    it('CowSwap intent quote: fill exactly at the minimum → no warning', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        quote: makeIntentQuote('100.5', '100'),
        simulationResult: makeSimulation({
          status: 'confirmed',
          incoming: [{ fungibleId: 'usdc', quantity: '100' }],
        }),
      });
      expect(r.warning).toBeNull();
      expect(r.blocksAutoSign).toBe(false);
    });

    it('CowSwap intent quote: one wei below the minimum → warns', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        quote: makeIntentQuote('100.000000000000000001', '100.000000000000000001'),
        simulationResult: makeSimulation({
          status: 'confirmed',
          incoming: [{ fungibleId: 'usdc', quantity: '100.000000000000000000' }],
        }),
      });
      expect(r.warning?.title).toBe('Output amount mismatch');
    });
  });

  describe('unverified detection (UnverifiedWarning trigger)', () => {
    const unsupportedChain = {
      ...ethereum,
      flags: { ...ethereum.flags, supportsSimulations: false },
    } as NetworkInfo;

    it('unsupported chain → "unsupported network", even before any simulation', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        inputNetwork: unsupportedChain,
        simulationResult: null,
      });
      expect(r.unverified).toBe(true);
      expect(r.unverifiedReason).toBe('unsupported-network');
      expect(r.warning).toBeNull();
      expect(r.blocksAutoSign).toBe(true);
    });

    it('unsupported chain wins over a severity warning from a simulation', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        inputNetwork: unsupportedChain,
        simulationResult: makeSimulation({
          warnings: [{ severity: 'Yellow', title: 'Risky', description: 'd', details: '' }],
          incoming: [{ fungibleId: 'usdc', quantity: '100' }],
        }),
      });
      expect(r.unverified).toBe(true);
      expect(r.unverifiedReason).toBe('unsupported-network');
      expect(r.warning?.title).toBe('Risky');
    });

    it('empty warnings with an inspectable action → no card, no block', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: makeSimulation({
          status: 'confirmed',
          incoming: [{ fungibleId: 'usdc', quantity: '100' }],
        }),
      });
      expect(r.unverified).toBe(false);
      expect(r.unverifiedReason).toBeNull();
      expect(r.warning).toBeNull();
      expect(r.blocksAutoSign).toBe(false);
    });

    it('no interpreted action and no warnings → "simulation incomplete"', () => {
      const sim: SimulationResult = {
        data: { action: null, warnings: [] },
      } as unknown as InterpretResponse;
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: sim,
      });
      expect(r.unverified).toBe(true);
      expect(r.unverifiedReason).toBe('simulation-incomplete');
      expect(r.blocksAutoSign).toBe(true);
      expect(r.warning).toBeNull();
    });

    it('no interpreted action but a severity warning → the severity card, not unverified', () => {
      const sim: SimulationResult = {
        data: {
          action: null,
          warnings: [{ severity: 'Yellow', title: 'Risky', description: 'd', details: '' }],
        },
      } as unknown as InterpretResponse;
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: sim,
      });
      expect(r.unverified).toBe(false);
      expect(r.warning?.title).toBe('Risky');
      expect(r.blocksAutoSign).toBe(true);
    });

    it('Gray severity → unverified "unsupported network", no danger, blocks auto-sign', () => {
      const sim = makeSimulation({
        warnings: [
          {
            severity: 'Gray',
            title: 'Unverified',
            description: '',
            details: '',
          },
        ],
        incoming: [{ fungibleId: 'usdc', quantity: '100' }],
      });
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: sim,
      });
      expect(r.unverified).toBe(true);
      expect(r.unverifiedReason).toBe('unsupported-network');
      expect(r.dangerTitle).toBeNull();
      expect(r.blocksAutoSign).toBe(true);
      expect(r.warning).toBeNull();
    });

    it('no incoming transfer matches outputFungibleId → not unverified', () => {
      const sim = makeSimulation({
        incoming: [{ fungibleId: 'dai', quantity: '100' }],
      });
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: sim,
      });
      expect(r.unverified).toBe(false);
      expect(r.warning).toBeNull();
    });

    it('cross-chain with no incoming transfer for outputFungibleId → not unverified', () => {
      const sim = makeSimulation({
        status: 'confirmed',
        outgoingFungibleId: 'eth',
      });
      const r = resolveTransactionWarning({
        ...baseInputs,
        formState: { ...baseFormState, outputChain: 'arbitrum' },
        simulationResult: sim,
      });
      expect(r.unverified).toBe(false);
      expect(r.warning).toBeNull();
      expect(r.blocksAutoSign).toBe(false);
      expect(r.dangerTitle).toBeNull();
    });

    it('cross-chain still "simulation incomplete" when there is no inspectable action', () => {
      const sim: SimulationResult = {
        data: { action: null, warnings: [] },
      } as unknown as InterpretResponse;
      const r = resolveTransactionWarning({
        ...baseInputs,
        formState: { ...baseFormState, outputChain: 'arbitrum' },
        simulationResult: sim,
      });
      expect(r.unverified).toBe(true);
      expect(r.unverifiedReason).toBe('simulation-incomplete');
      expect(r.blocksAutoSign).toBe(true);
    });

    it('multiple incoming transfers match → not unverified', () => {
      const sim = makeSimulation({
        incoming: [
          { fungibleId: 'usdc', quantity: '50' },
          { fungibleId: 'usdc', quantity: '60' },
        ],
      });
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: sim,
      });
      expect(r.unverified).toBe(false);
      expect(r.warning).toBeNull();
    });

    it('cross-chain with multiple incoming transfers → not unverified', () => {
      const sim = makeSimulation({
        incoming: [
          { fungibleId: 'usdc', quantity: '50' },
          { fungibleId: 'usdc', quantity: '60' },
        ],
      });
      const r = resolveTransactionWarning({
        ...baseInputs,
        formState: { ...baseFormState, outputChain: 'arbitrum' },
        simulationResult: sim,
      });
      expect(r.unverified).toBe(false);
    });

    it('Gray severity coexists with Yellow severity (parallel UI)', () => {
      const sim = makeSimulation({
        warnings: [
          {
            severity: 'Gray',
            title: 'Unverified',
            description: '',
            details: '',
          },
          { severity: 'Yellow', title: 'Risky', description: 'd', details: '' },
        ],
        incoming: [{ fungibleId: 'usdc', quantity: '100' }],
      });
      const r = resolveTransactionWarning({
        ...baseInputs,
        simulationResult: sim,
      });
      expect(r.unverified).toBe(true); // UnverifiedWarning shows
      expect(r.warning?.title).toBe('Risky'); // TransactionWarning shows too
      expect(r.dangerTitle).toBe('Proceed Anyway');
    });
  });

  describe('price impact that needs confirmation', () => {
    const cleanSimulation = makeSimulation({
      incoming: [{ fungibleId: 'usdc', quantity: '100' }],
    });

    it('turns the button into "Proceed Anyway" before simulation, with no card', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        priceImpactNeedsConfirmation: true,
        simulationResult: null,
      });
      expect(r.dangerTitle).toBe('Proceed Anyway');
      expect(r.warning).toBeNull();
      expect(r.unverified).toBe(false);
    });

    it('stops the automatic signature after a clean simulation', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        priceImpactNeedsConfirmation: true,
        simulationResult: cleanSimulation,
      });
      expect(r.blocksAutoSign).toBe(true);
      expect(r.dangerTitle).toBe('Proceed Anyway');
      expect(r.warning).toBeNull();
    });

    it('a clean simulation without price impact still signs automatically', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        priceImpactNeedsConfirmation: false,
        simulationResult: cleanSimulation,
      });
      expect(r.blocksAutoSign).toBe(false);
      expect(r.dangerTitle).toBeNull();
    });

    it('does not replace a simulation warning card', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        priceImpactNeedsConfirmation: true,
        simulationResult: makeSimulation({ status: 'failed' }),
      });
      expect(r.warning?.title).toBe('Transaction will fail');
      expect(r.blocksAutoSign).toBe(true);
      expect(r.dangerTitle).toBe('Proceed Anyway');
    });

    it('keeps a form-state warning card and adds the danger title', () => {
      const quote = {
        outputAmount: { currency: 'usd', quantity: '100', value: null, usdValue: null },
        error: { code: 1, message: 'Need more ETH' },
      } as unknown as Quote2;
      const r = resolveTransactionWarning({
        ...baseInputs,
        quote,
        priceImpactNeedsConfirmation: true,
        simulationResult: null,
      });
      expect(r.warning?.title).toBe('Insufficient balance');
      expect(r.dangerTitle).toBe('Proceed Anyway');
    });
  });

  describe('quote.error code 3 (no wallet)', () => {
    const errors = [
      { message: 'No wallet was provided for this trade', hint: 2 },
      { message: '', hint: undefined },
      { message: 'anything', hint: 7 },
    ];

    it.each(errors)('no card and no danger title for %o', (error) => {
      const quote = {
        outputAmount: { currency: 'usd', quantity: '100', value: null, usdValue: null },
        error: { code: 3, ...error },
      } as unknown as Quote2;
      const r = resolveTransactionWarning({
        ...baseInputs,
        quote,
        simulationResult: null,
      });
      expect(r.warning).toBeNull();
      expect(r.dangerTitle).toBeNull();
    });

    it('no danger title even when price impact needs confirmation', () => {
      const quote = {
        outputAmount: { currency: 'usd', quantity: '100', value: null, usdValue: null },
        error: { code: 3, message: 'No wallet was provided for this trade', hint: 2 },
      } as unknown as Quote2;
      const r = resolveTransactionWarning({
        ...baseInputs,
        quote,
        priceImpactNeedsConfirmation: true,
        simulationResult: null,
      });
      expect(r.warning).toBeNull();
      expect(r.dangerTitle).toBeNull();
    });
  });

  describe('form-state warnings (existing behavior preserved)', () => {
    it('cross-chain to non-bridging network', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        formState: { ...baseFormState, outputChain: 'unbridgeable' },
        outputNetwork: {
          ...ethereum,
          id: 'unbridgeable',
          name: 'Unbridgeable',
          flags: { ...ethereum.flags, supportsBridging: false },
        } as NetworkInfo,
        simulationResult: null,
      });
      expect(r.warning?.title).toContain('doesn’t support bridging');
    });
  });

  describe('quote.error banners', () => {
    const SENTINEL = 'BACKEND-SENTINEL';

    function resolveForError(code: number, message: string) {
      const quote = {
        outputAmount: {
          currency: 'usd',
          quantity: '100',
          value: null,
          usdValue: null,
        },
        error: { code, message, hint: null },
      } as unknown as Quote2;
      return resolveTransactionWarning({ ...baseInputs, quote, simulationResult: null });
    }

    function expectNoSentinel(warning: object | null) {
      for (const value of Object.values(warning ?? {})) {
        expect(String(value)).not.toContain(SENTINEL);
      }
    }

    it('code 1 → Insufficient balance with client-owned wording (no danger, no block)', () => {
      const r = resolveForError(1, SENTINEL);
      expect(r.warning).toEqual({
        variant: 'warning',
        title: 'Insufficient balance',
        description: 'Input asset balance is not enough',
      });
      expectNoSentinel(r.warning);
      expect(r.dangerTitle).toBeNull();
      expect(r.blocksAutoSign).toBe(false);
    });

    it('code 2 → Insufficient gas balance with client-owned wording', () => {
      const r = resolveForError(2, SENTINEL);
      expect(r.warning).toEqual({
        variant: 'warning',
        title: 'Insufficient gas balance',
        description: 'Base asset balance is not enough to cover network fee',
      });
      expectNoSentinel(r.warning);
    });

    it('code 4 → neutral Error with client-owned geo-block wording', () => {
      const r = resolveForError(4, SENTINEL);
      expect(r.warning).toEqual({
        variant: 'neutral',
        title: 'Error',
        description: 'Trading is not allowed in your country',
      });
      expectNoSentinel(r.warning);
    });

    // Code 3 is owned by WLT-3351 (no wallet → enabled "Add wallet"), which
    // returns no banner at all. Keeping it out of this table lets either PR
    // land first without breaking the other.
    it.each([
      [0, 'zero-code message'],
      [5, "Token can't be transferred: Fee-On-Transfer (FoT) tokens aren't supported!"],
      [99, 'Some FUTURE error, with Mixed Case & punctuation?!'],
      [-1, 'negative code message'],
    ])('code %i → neutral Error with the backend message as is', (code, message) => {
      const r = resolveForError(code, message);
      expect(r.warning).toEqual({ variant: 'neutral', title: 'Error', description: message });
      expect(r.dangerTitle).toBeNull();
    });

    it.each([0, 1, 2, 3, 4, 5, 99])('code %i is never titled "Transaction will fail"', (code) => {
      const r = resolveForError(code, 'Transaction will fail');
      expect(r.warning?.title).not.toBe('Transaction will fail');
    });
  });

  describe('quote errors (whole quotes request failed)', () => {
    it('backend-authored title, detail and dApp referral are shown verbatim', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        quote: null,
        quotesQuery: makeFailedQuotesQuery(
          new QuotesError('Incorrect trade parameters', 400, {
            title: 'Unshielding not supported',
            detail: 'Please use ${DAPP} to unshield.',
            dappName: 'Zama',
            dappUrl: 'https://app.zama.org/',
          }),
        ),
        simulationResult: null,
      });
      expect(r.warning).toEqual({
        variant: 'warning',
        title: 'Unshielding not supported',
        description: 'Please use ${DAPP} to unshield.',
        dapp: { name: 'Zama', url: 'https://app.zama.org/' },
      });
      expect(r.dangerTitle).toBeNull();
      expect(r.blocksAutoSign).toBe(false);
    });

    it('backend title without detail keeps the status fallback description', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        quote: null,
        quotesQuery: makeFailedQuotesQuery(
          new QuotesError('No liquidity for this trade', 404, {
            title: 'Nothing to route',
            detail: null,
            dappName: null,
            dappUrl: null,
          }),
        ),
        simulationResult: null,
      });
      expect(r.warning).toEqual({
        variant: 'warning',
        title: 'Nothing to route',
        description: 'This pair can’t be swapped right now.',
      });
    });

    it.each([
      [400, 'Incorrect trade parameters'],
      [404, 'No providers available'],
      [500, 'Service unavailable'],
      [503, 'Service unavailable'],
      [418, 'Unable to fetch quotes'],
    ])('status %s without backend wording → "%s"', (status, title) => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        quote: null,
        quotesQuery: makeFailedQuotesQuery(new QuotesError('x', status)),
        simulationResult: null,
      });
      expect(r.warning?.title).toBe(title);
      expect(r.warning?.description).toBeTruthy();
      expect(r.warning?.dapp).toBeUndefined();
    });

    it('is hidden while the next quotes request is loading', () => {
      const r = resolveTransactionWarning({
        ...baseInputs,
        quote: null,
        quotesQuery: {
          ...makeFailedQuotesQuery(new QuotesError('x', 500)),
          isLoading: true,
        },
        simulationResult: null,
      });
      expect(r.warning).toBeNull();
    });
  });
});

describe('resolveTransactionWarning: intent quotes', () => {
  function makeIntentQuote(outputQuantity: string, ecosystem: 'evm' | 'solana' = 'evm'): Quote2 {
    return {
      ...makeQuote(outputQuantity),
      quoteId: 'q-1',
      transactionSwap: null,
      intentSwap:
        ecosystem === 'evm'
          ? {
              evm: { types: {}, primaryType: 'Order', domain: {}, message: {} },
              solana: null,
            }
          : { evm: null, solana: 'AQID' },
    } as unknown as Quote2;
  }

  it('a null interpreted action alone does not make an intent unverified', () => {
    const sim: SimulationResult = {
      data: { action: null, warnings: [] },
    } as unknown as InterpretResponse;
    const r = resolveTransactionWarning({
      ...baseInputs,
      quote: makeIntentQuote('100'),
      simulationResult: sim,
    });
    expect(r.unverified).toBe(false);
    expect(r.blocksAutoSign).toBe(false);
  });

  it('an interpreted action with no transfers does not make an intent unverified', () => {
    const sim = makeSimulation({ status: 'confirmed', incoming: [] });
    const r = resolveTransactionWarning({
      ...baseInputs,
      quote: makeIntentQuote('100'),
      simulationResult: sim,
    });
    expect(r.unverified).toBe(false);
    expect(r.blocksAutoSign).toBe(false);
  });

  it('the output-mismatch check still runs when the signature simulation returns a matching transfer', () => {
    const sim = makeSimulation({
      incoming: [{ fungibleId: 'usdc', quantity: '50' }],
    });
    const r = resolveTransactionWarning({
      ...baseInputs,
      quote: makeIntentQuote('100'),
      simulationResult: sim,
    });
    expect(r.warning?.title).toBe('Output amount mismatch');
    expect(r.blocksAutoSign).toBe(true);
  });

  it('Gray severity still marks an intent unverified', () => {
    const sim = makeSimulation({
      warnings: [{ severity: 'Gray', title: 'Unverified', description: '', details: '' }],
      incoming: [{ fungibleId: 'usdc', quantity: '100' }],
    });
    const r = resolveTransactionWarning({
      ...baseInputs,
      quote: makeIntentQuote('100'),
      simulationResult: sim,
    });
    expect(r.unverified).toBe(true);
  });

  it('a Solana intent, which is not simulated, is not unverified', () => {
    const r = resolveTransactionWarning({
      ...baseInputs,
      quote: makeIntentQuote('100', 'solana'),
      simulationResult: null,
    });
    expect(r.unverified).toBe(false);
    expect(r.blocksAutoSign).toBe(false);
  });

  it('a classic quote with a null interpreted action is still unverified', () => {
    const sim: SimulationResult = {
      data: { action: null, warnings: [] },
    } as unknown as InterpretResponse;
    const r = resolveTransactionWarning({
      ...baseInputs,
      quote: makeQuote('100'),
      simulationResult: sim,
    });
    expect(r.unverified).toBe(true);
    expect(r.blocksAutoSign).toBe(true);
  });
});
