import { validateDappTransaction } from './validateDappTransaction';

const transaction = {
  from: '0x0000000000000000000000000000000000000001',
  to: '0x0000000000000000000000000000000000000002',
  value: '0x1',
};

const CALL_A = '0xa9059cbb000000000000000000000000000000000000000000000000000000000000aAaA';
const CALL_B = '0xa9059cbb000000000000000000000000000000000000000000000000000000000000bbbb';

describe('call data from a site', () => {
  test('`input` is used as `data` when `data` is missing', () => {
    expect(validateDappTransaction({ ...transaction, input: CALL_A })).toEqual({
      ...transaction,
      data: CALL_A,
    });
  });

  test.each([null, undefined])('`input` is used as `data` when `data` is %s', (data) => {
    const result = validateDappTransaction({ ...transaction, data, input: CALL_A });
    expect(result).toEqual({ ...transaction, data: CALL_A });
    expect(result).not.toHaveProperty('input');
  });

  test('`data` and `input` may both be sent when they are equal', () => {
    const result = validateDappTransaction({
      ...transaction,
      data: CALL_A,
      input: CALL_A.toLowerCase(),
    });
    expect(result).toEqual({ ...transaction, data: CALL_A });
    expect(result).not.toHaveProperty('input');
  });

  test.each([
    [CALL_A, CALL_B],
    ['0x', CALL_B],
    [CALL_A, '0x'],
    ['', CALL_B],
  ])('`data` %j with a different `input` %j is declined', (data, input) => {
    expect(() => validateDappTransaction({ ...transaction, data, input })).toThrow(
      '"data" and "input"',
    );
  });

  test('`data` alone is kept as it is', () => {
    expect(validateDappTransaction({ ...transaction, data: CALL_A })).toEqual({
      ...transaction,
      data: CALL_A,
    });
  });
});

describe('transaction fields from a site', () => {
  test('fields the signer does not use are dropped', () => {
    expect(
      validateDappTransaction({
        ...transaction,
        data: CALL_A,
        gas: '0x5208',
        nonce: '0x1',
        chainId: '0x1',
        maxFeePerGas: '0x2',
        maxPriorityFeePerGas: '0x1',
        accessList: [],
        somethingElse: '0x1234',
        maxFeePerBlobGas: '0x1',
        blobVersionedHashes: ['0x01'],
      }),
    ).toEqual({
      ...transaction,
      data: CALL_A,
      gas: '0x5208',
      nonce: '0x1',
      chainId: '0x1',
      maxFeePerGas: '0x2',
      maxPriorityFeePerGas: '0x1',
      accessList: [],
    });
  });

  test.each(['customData', 'paymasterParams'])('%s is still declined', (field) => {
    expect(() => validateDappTransaction({ ...transaction, [field]: {} })).toThrow(field);
  });
});

describe('recipient from a site', () => {
  test.each([
    'vitalik.eth',
    'example.com',
    '0000000000000000000000000000000000000002',
    '0x00000000000000000000000000000000000002',
    '0x000000000000000000000000000000000000000002',
    '0x000000000000000000000000000000000000000g',
    'XE7338O073KYGTWWZN0F2WZ0R8PX5ZPPZS',
    '',
    '0x',
    ' 0x0000000000000000000000000000000000000002',
    2,
    {},
    ['0x0000000000000000000000000000000000000002'],
  ])('a recipient that is not a hex address is declined: %j', (to) => {
    expect(() => validateDappTransaction({ ...transaction, to })).toThrow('"to"');
  });

  test.each([
    '0x0000000000000000000000000000000000000002',
    '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
    '0xD8DA6BF26964AF9D7EED9E03E53415D37AA96045',
  ])('a hex address is accepted: %s', (to) => {
    expect(validateDappTransaction({ ...transaction, to })).toEqual({ ...transaction, to });
  });

  test.each([null, undefined])('a contract deployment may leave the recipient %s', (to) => {
    expect(validateDappTransaction({ from: transaction.from, to, data: '0x6000' })).toEqual({
      from: transaction.from,
      to,
      data: '0x6000',
    });
  });
});
