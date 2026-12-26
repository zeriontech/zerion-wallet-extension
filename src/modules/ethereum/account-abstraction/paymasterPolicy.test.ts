import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { INTERNAL_ORIGIN } from 'src/background/constants';
import { isZerionOriginatedTx, shouldSignAsPaymasterTx } from './paymasterPolicy';

vi.mock('src/background/constants', () => import('src/background/constants.mock'));

const network = (supportsSponsoredTransactions: boolean) =>
  ({ id: 'test', flags: { supportsSponsoredTransactions } }) as NetworkInfo;

const transaction = {
  customData: {
    paymasterParams: {
      paymaster: '0x0000000000000000000000000000000000000003',
      paymasterInput: '0x',
    },
  },
};

describe('shouldSignAsPaymasterTx', () => {
  test('a transaction without paymaster params is regular on every chain', () => {
    for (const supported of [true, false]) {
      const params = { network: network(supported), isZerionOriginated: false };
      expect(shouldSignAsPaymasterTx({ ...params, transaction: {} })).toBe(false);
      expect(shouldSignAsPaymasterTx({ ...params, transaction: { customData: null } })).toBe(false);
    }
  });

  test('sponsorship from Zerion on a supported chain is allowed', () => {
    expect(
      shouldSignAsPaymasterTx({ transaction, network: network(true), isZerionOriginated: true }),
    ).toBe(true);
  });

  test.each([
    { supported: true, isZerionOriginated: false },
    { supported: false, isZerionOriginated: true },
    { supported: false, isZerionOriginated: false },
  ])('throws for %o', ({ supported, isZerionOriginated }) => {
    expect(() =>
      shouldSignAsPaymasterTx({ transaction, network: network(supported), isZerionOriginated }),
    ).toThrow(/paymaster/i);
  });
});

describe('isZerionOriginatedTx', () => {
  test.each([
    [{ initiator: INTERNAL_ORIGIN }, true],
    [{ initiator: 'https://dapp.test', sponsoredByZerion: true }, true],
    [{ initiator: 'https://dapp.test', sponsoredByZerion: false }, false],
    [{ initiator: 'https://dapp.test' }, false],
  ])('%o -> %s', (context, expected) => {
    expect(isZerionOriginatedTx(context)).toBe(expected);
  });
});
