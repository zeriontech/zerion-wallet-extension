import type { IncomingTransactionAA } from '../types/IncomingTransaction';
import { getEip712TxType } from '../account-abstraction/zksync-patch';
import { prepareTransaction } from './prepareTransaction';
import { validateDappTransaction } from './validateDappTransaction';

const transaction = {
  from: '0x0000000000000000000000000000000000000001',
  to: '0x0000000000000000000000000000000000000002',
  value: '0x1',
};

const MALFORMED = ['\u200b2', ' 2', '2 ', '2x', '0x', '0x2x', '', '-1', '+2', '1e0', '0X2'];

describe('transaction type', () => {
  test.each([...MALFORMED, '0x71', '113', 113, 3, '0x3', 5, -1, 1.5, NaN, true, {}, [2]])(
    'a site may not request type %j',
    (type) => {
      expect(() => validateDappTransaction({ ...transaction, type })).toThrow('type');
    },
  );

  test.each([
    [0, 0],
    [1, 1],
    [2, 2],
    [4, 4],
    ['0x0', 0],
    ['0x2', 2],
    ['0x02', 2],
    ['2', 2],
  ])('a site may request type %j', (type, expected) => {
    expect(validateDappTransaction({ ...transaction, type })).toEqual({
      ...transaction,
      type: expected,
    });
  });

  test.each([{}, { type: null }, { type: undefined }])('the type is optional: %o', (fields) => {
    const input = { ...transaction, ...fields };
    expect(validateDappTransaction(input)).toEqual(input);
  });

  test.each(MALFORMED)('preparing a transaction with type %j throws', (type) => {
    expect(() => prepareTransaction({ ...transaction, type } as IncomingTransactionAA)).toThrow(
      'type',
    );
  });

  test.each([
    ['0x2', 2],
    ['2', 2],
    ['0x71', 113],
    [113, 113],
  ])('preparing a transaction with type %j keeps it', (type, expected) => {
    expect(prepareTransaction({ ...transaction, type } as IncomingTransactionAA).type).toBe(
      expected,
    );
  });

  test('the paymaster form is only used for its own type', () => {
    expect(getEip712TxType(undefined)).toBe(113);
    expect(getEip712TxType(null)).toBe(113);
    expect(getEip712TxType(113)).toBe(113);
    for (const type of [NaN, 0, 2]) {
      expect(() => getEip712TxType(type)).toThrow('type');
    }
  });
});
