import {
  NODE_FEES,
  OFFLINE_SIGNER_ADDRESS,
  signOffline,
} from 'src/modules/ethereum/transactions/signOffline.fixtures';
import type { Quote2, TransactionEVM } from './Quote';
import {
  filterQuotesByIntentCapability,
  isExecutableQuote,
  isIntentQuote,
  toIncomingTransaction,
} from './Quote';
import {
  INTENT_EVM,
  INTENT_SOLANA,
  QUOTE_ERROR,
  SWAP_TX_EVM,
  errorQuote,
  intentQuote,
  intentQuoteWithoutId,
  onChainQuote,
} from './Quote.fixtures';

type QuoteFields = Pick<Quote2, 'error' | 'transactionSwap' | 'intentSwap' | 'quoteId'>;

const errors = { null: null, set: QUOTE_ERROR } as const;
const transactionSwaps = {
  null: null,
  set: { evm: SWAP_TX_EVM, solana: null },
} as const;
const intentSwaps = {
  null: null,
  evm: INTENT_EVM,
  solana: INTENT_SOLANA,
} as const;
const quoteIds = { empty: '', set: 'q-123' } as const;

// Expected values written out from web's Quote.ts @ 60bd6e501, not computed.
// [error, transactionSwap, intentSwap, quoteId, isIntentQuote, isExecutableQuote]
const TABLE: Array<
  [
    keyof typeof errors,
    keyof typeof transactionSwaps,
    keyof typeof intentSwaps,
    keyof typeof quoteIds,
    boolean,
    boolean,
  ]
> = [
  ['null', 'null', 'null', 'empty', false, false],
  ['null', 'null', 'null', 'set', false, false],
  ['null', 'null', 'evm', 'empty', false, false],
  ['null', 'null', 'evm', 'set', true, true],
  ['null', 'null', 'solana', 'empty', false, false],
  ['null', 'null', 'solana', 'set', true, true],
  ['null', 'set', 'null', 'empty', false, true],
  ['null', 'set', 'null', 'set', false, true],
  ['null', 'set', 'evm', 'empty', false, true],
  ['null', 'set', 'evm', 'set', true, true],
  ['null', 'set', 'solana', 'empty', false, true],
  ['null', 'set', 'solana', 'set', true, true],
  ['set', 'null', 'null', 'empty', false, false],
  ['set', 'null', 'null', 'set', false, false],
  ['set', 'null', 'evm', 'empty', false, false],
  ['set', 'null', 'evm', 'set', true, false],
  ['set', 'null', 'solana', 'empty', false, false],
  ['set', 'null', 'solana', 'set', true, false],
  ['set', 'set', 'null', 'empty', false, false],
  ['set', 'set', 'null', 'set', false, false],
  ['set', 'set', 'evm', 'empty', false, false],
  ['set', 'set', 'evm', 'set', true, false],
  ['set', 'set', 'solana', 'empty', false, false],
  ['set', 'set', 'solana', 'set', true, false],
];

describe('isIntentQuote and isExecutableQuote', () => {
  test('the table covers all 24 combinations exactly once', () => {
    const keys = new Set(TABLE.map((row) => row.slice(0, 4).join('/')));
    expect(TABLE).toHaveLength(24);
    expect(keys.size).toBe(24);
  });

  test.each(TABLE)(
    'error=%s transactionSwap=%s intentSwap=%s quoteId=%s → intent=%s executable=%s',
    (error, transactionSwap, intentSwap, quoteId, intent, executable) => {
      const quote: QuoteFields = {
        error: errors[error],
        transactionSwap: transactionSwaps[transactionSwap],
        intentSwap: intentSwaps[intentSwap],
        quoteId: quoteIds[quoteId],
      };
      expect(isIntentQuote(quote)).toBe(intent);
      expect(isExecutableQuote(quote)).toBe(executable);
    },
  );
});

describe('filterQuotesByIntentCapability', () => {
  const stream = [intentQuote, onChainQuote, errorQuote, intentQuoteWithoutId];

  test('drops intent quotes and keeps order when intents are disallowed', () => {
    expect(filterQuotesByIntentCapability(stream, false)).toEqual([
      onChainQuote,
      errorQuote,
      intentQuoteWithoutId,
    ]);
  });

  test('keeps every quote in order when intents are allowed', () => {
    expect(filterQuotesByIntentCapability(stream, true)).toEqual(stream);
  });

  test('passes null through', () => {
    expect(filterQuotesByIntentCapability(null, false)).toBeNull();
    expect(filterQuotesByIntentCapability(null, true)).toBeNull();
  });
});

describe('toIncomingTransaction gives the signer a transaction it accepts', () => {
  // Backend fee shapes: 100 is a gas price, 200/10 are max fee/tip
  const FEES = {
    none: { gasPrice: null, maxFee: null, maxPriorityFee: null },
    classic: { gasPrice: '0x64', maxFee: null, maxPriorityFee: null },
    eip1559: { gasPrice: null, maxFee: '0xc8', maxPriorityFee: '0xa' },
    maxFeeOnly: { gasPrice: null, maxFee: '0xc8', maxPriorityFee: null },
    tipOnly: { gasPrice: null, maxFee: null, maxPriorityFee: '0xa' },
    classicAnd1559: { gasPrice: '0x64', maxFee: '0xc8', maxPriorityFee: '0xa' },
  } as const;

  const node = NODE_FEES.eip1559;

  // Expected values written out from ethers' populateTransaction rules, not computed.
  // A fee the transaction does not carry is filled in by the node (NODE_FEES).
  // [type, fees, signed type, gasPrice, maxFeePerGas, maxPriorityFeePerGas]
  const TABLE: Array<
    [string, keyof typeof FEES, number, bigint | null, bigint | null, bigint | null]
  > = [
    ['0x0', 'none', 0, node.gasPrice, null, null],
    ['0x0', 'classic', 0, 100n, null, null],
    ['0x0', 'eip1559', 2, null, 200n, 10n],
    ['0x0', 'maxFeeOnly', 2, null, 200n, node.maxPriorityFeePerGas],
    ['0x0', 'tipOnly', 2, null, node.maxFeePerGas, 10n],
    ['0x0', 'classicAnd1559', 2, null, 200n, 10n],
    ['0x1', 'none', 1, node.gasPrice, null, null],
    ['0x1', 'classic', 1, 100n, null, null],
    ['0x1', 'eip1559', 2, null, 200n, 10n],
    ['0x1', 'maxFeeOnly', 2, null, 200n, node.maxPriorityFeePerGas],
    ['0x1', 'tipOnly', 2, null, node.maxFeePerGas, 10n],
    ['0x1', 'classicAnd1559', 2, null, 200n, 10n],
    ['0x2', 'none', 2, null, node.maxFeePerGas, node.maxPriorityFeePerGas],
    ['0x2', 'classic', 0, 100n, null, null],
    ['0x2', 'eip1559', 2, null, 200n, 10n],
    ['0x2', 'maxFeeOnly', 2, null, 200n, node.maxPriorityFeePerGas],
    ['0x2', 'tipOnly', 2, null, node.maxFeePerGas, 10n],
    ['0x2', 'classicAnd1559', 2, null, 200n, 10n],
  ];

  function backendTx(type: string, fees: keyof typeof FEES): TransactionEVM {
    return {
      type,
      from: OFFLINE_SIGNER_ADDRESS,
      to: '0x3a37ea103a62ef390580241268cd8cc00a3e15e5',
      nonce: '0x7',
      chainId: '0x1079', // Tempo, 4217
      gas: '0x5208',
      value: '0x0',
      data: '0x',
      customData: null,
      ...FEES[fees],
    };
  }

  test('the table covers all 18 type and fee combinations exactly once', () => {
    const keys = new Set(TABLE.map((row) => row.slice(0, 2).join('/')));
    expect(TABLE).toHaveLength(18);
    expect(keys.size).toBe(18);
  });

  test.each(TABLE)(
    'type=%s fees=%s → signed as type %s',
    async (type, fees, signedType, gasPrice, maxFeePerGas, maxPriorityFeePerGas) => {
      const signed = await signOffline(toIncomingTransaction(backendTx(type, fees)));
      expect(signed.type).toBe(signedType);
      expect(signed.type === 2 ? null : signed.gasPrice).toBe(gasPrice);
      expect(signed.type === 2 ? signed.maxFeePerGas : null).toBe(maxFeePerGas);
      expect(signed.type === 2 ? signed.maxPriorityFeePerGas : null).toBe(maxPriorityFeePerGas);
    },
  );

  test.each([
    ['0x3', 3],
    ['0x4', 4],
    ['0x71', 113], // zkSync EIP-712
  ])('leaves a type %s transaction and its fees as they are', (type, parsedType) => {
    for (const fees of Object.keys(FEES) as Array<keyof typeof FEES>) {
      const tx = toIncomingTransaction(backendTx(type, fees));
      const { gasPrice, maxFee, maxPriorityFee } = FEES[fees];
      expect(tx.type).toBe(parsedType);
      if (maxFee != null || maxPriorityFee != null) {
        expect(tx.maxFeePerGas).toBe(maxFee);
        expect(tx.maxPriorityFeePerGas).toBe(maxPriorityFee);
        expect(tx.gasPrice).toBeUndefined();
      } else {
        expect(tx.gasPrice ?? null).toBe(gasPrice);
      }
    }
  });
});
