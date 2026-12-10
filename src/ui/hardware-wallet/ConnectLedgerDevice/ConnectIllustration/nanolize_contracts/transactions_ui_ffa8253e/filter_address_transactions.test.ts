import { describe, expect, test } from 'vitest';

import type { TransactionObject } from 'src/modules/ethereum/transactions/types';
import type { StringBase64 } from 'src/shared/types/StringBase64';
import { filterAddressTransactions } from 'src/ui/transactions/filterAddressTransactions';

const serializedSolanaTransaction =
  'AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAEDarRgslFN7E63uFxHf0Ao8BfjowQR+6pglu47XWcXPFiZJYJfv0+ZDQOE8wHfCqPZrECMfaQNmEy9Z1wP76itKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeq3qgLNASWraEr/dfmvFK6mJ5FeoAp+qe3wJb3ECAskBAgIAAQwCAAAAIB2aAAAAAAA=' as StringBase64;

function evmTransaction(from: string, hash: string): TransactionObject {
  return {
    hash,
    transaction: {
      hash,
      from,
      to: '0x0000000000000000000000000000000000000001',
      nonce: 0,
      gasLimit: '21000',
      data: '0x',
      value: '0',
      chainId: 1,
      type: 2,
      maxFeePerGas: '1000000000',
      maxPriorityFeePerGas: '1000000',
    },
    timestamp: 1,
    initiator: from,
  };
}

function solanaTransaction(publicKey: string, signature: string): TransactionObject {
  return {
    signature,
    publicKey,
    solanaBase64: serializedSolanaTransaction,
    signatureStatus: null,
    timestamp: 1,
    initiator: publicKey,
  };
}

function senderAddress(transaction: TransactionObject): string {
  return transaction.transaction ? transaction.transaction.from : transaction.publicKey;
}

describe('filterAddressTransactions', () => {
  test('returns no transactions for empty inputs', () => {
    const evm = evmTransaction(
      '0xA11cE00000000000000000000000000000000000',
      '0x0000000000000000000000000000000000000000000000000000000000000001',
    );
    const solana = solanaTransaction(
      '11111111111111111111111111111111',
      '1111111111111111111111111111111111111111111111111111111111111111',
    );

    expect(
      filterAddressTransactions(
        { address: '0x0000000000000000000000000000000000000000' },
        [],
      ),
    ).toEqual([]);
    expect(filterAddressTransactions({ addresses: [] }, [evm, solana])).toEqual([]);
  });

  test('matches a single EVM address without regard to hexadecimal letter case', () => {
    const transactions = [
      evmTransaction(
        '0xA11cE00000000000000000000000000000000000',
        '0x0000000000000000000000000000000000000000000000000000000000000001',
      ),
      evmTransaction(
        '0xB0b0000000000000000000000000000000000000',
        '0x0000000000000000000000000000000000000000000000000000000000000002',
      ),
      solanaTransaction(
        '11111111111111111111111111111111',
        '1111111111111111111111111111111111111111111111111111111111111111',
      ),
    ];

    expect(
      filterAddressTransactions(
        { address: '0xa11Ce00000000000000000000000000000000000' },
        transactions,
      ).map(senderAddress),
    ).toEqual(['0xA11cE00000000000000000000000000000000000']);
  });

  test('matches every requested address across EVM and Solana transactions in input order', () => {
    const transactions = [
      solanaTransaction(
        '11111111111111111111111111111111',
        '1111111111111111111111111111111111111111111111111111111111111111',
      ),
      evmTransaction(
        '0xA11cE00000000000000000000000000000000000',
        '0x0000000000000000000000000000000000000000000000000000000000000001',
      ),
      solanaTransaction(
        'So11111111111111111111111111111111111111112',
        '1111111111111111111111111111111111111111111111111111111111111112',
      ),
      evmTransaction(
        '0xB0b0000000000000000000000000000000000000',
        '0x0000000000000000000000000000000000000000000000000000000000000002',
      ),
    ];

    expect(
      filterAddressTransactions(
        {
          addresses: [
            '0xa11ce00000000000000000000000000000000000',
            '11111111111111111111111111111111',
          ],
        },
        transactions,
      ).map(senderAddress),
    ).toEqual([
      '11111111111111111111111111111111',
      '0xA11cE00000000000000000000000000000000000',
    ]);
  });

  test('keeps non-EVM address matching case-sensitive', () => {
    const transactions = [
      solanaTransaction(
        'So11111111111111111111111111111111111111112',
        '1111111111111111111111111111111111111111111111111111111111111111',
      ),
      solanaTransaction(
        'so11111111111111111111111111111111111111112',
        '1111111111111111111111111111111111111111111111111111111111111112',
      ),
    ];

    expect(
      filterAddressTransactions(
        { address: 'So11111111111111111111111111111111111111112' },
        transactions,
      ).map(senderAddress),
    ).toEqual(['So11111111111111111111111111111111111111112']);
  });
});

