import type { PerpReferral } from '../api/requests/perp-referral.types';
import type { PerpPosition } from '../api/requests/perp-clearinghouse-state.types';
import { hasTradedOnHyperliquid, normalizeReferralCode, pickPrompt } from './pickPrompt';

const NO_REFERRER: PerpReferral = { referredBy: null };
const OTHER_CODE: PerpReferral = { referredBy: { referrer: '0xbb', code: 'OTHER' } };
const OUR_CODE: PerpReferral = { referredBy: { referrer: '0xaa', code: 'ZERIONAPP' } };
const POSITION = { coin: 'BTC' } as PerpPosition;

function pick(overrides: Partial<Parameters<typeof pickPrompt>[0]> = {}) {
  return pickPrompt({
    canSign: true,
    referralCode: 'ZERIONAPP',
    referral: NO_REFERRER,
    account: { accountValue: 100, positions: [POSITION] },
    ...overrides,
  });
}

describe('pickPrompt', () => {
  test('offers our code to a wallet with funds and no referrer', () => {
    expect(pick()).toEqual({ kind: 'referral', code: 'ZERIONAPP' });
  });

  test.each([
    ['another app’s code', OTHER_CODE],
    ['our code', OUR_CODE],
  ])('offers trading in Zerion, with the open position, to a wallet with %s', (_, referral) => {
    expect(pick({ referral })).toEqual({ kind: 'trade', position: POSITION });
  });

  test('has no position to name when none is open', () => {
    const account = { accountValue: 100, positions: [] };
    expect(pick({ referral: OTHER_CODE, account })).toEqual({ kind: 'trade', position: null });
  });

  test('offers trading in Zerion to a wallet with nothing on Hyperliquid yet', () => {
    const account = { accountValue: 0, positions: [] };
    expect(pick({ account })).toEqual({ kind: 'trade', position: null });
  });

  test('offers nothing to a wallet that cannot sign perps in our app', () => {
    expect(pick({ canSign: false })).toEqual({ kind: null, reason: 'cannot_sign' });
  });

  test('does not read a failed request as "no referrer" or "no funds"', () => {
    expect(pick({ referral: null })).toEqual({ kind: null, reason: 'referral_unavailable' });
    expect(pick({ account: null })).toEqual({ kind: null, reason: 'account_unavailable' });
  });

  test('never invents a code', () => {
    expect(pick({ referralCode: undefined })).toEqual({ kind: null, reason: 'no_referral_code' });
    expect(pick({ referralCode: '  ' })).toEqual({ kind: null, reason: 'no_referral_code' });
  });
});

test('normalizeReferralCode trims and rejects codes Hyperliquid would not accept', () => {
  expect(normalizeReferralCode(' ZERIONAPP ')).toBe('ZERIONAPP');
  expect(normalizeReferralCode('A'.repeat(21))).toBeNull();
  expect(normalizeReferralCode(null)).toBeNull();
});

test('hasTradedOnHyperliquid counts past volume and open positions', () => {
  const traded: PerpReferral = { referredBy: null, cumVlm: '12.5' };
  const untraded: PerpReferral = { referredBy: null, cumVlm: '0.0' };
  expect(hasTradedOnHyperliquid({ referral: traded, positionsCount: 0 })).toBe(true);
  expect(hasTradedOnHyperliquid({ referral: untraded, positionsCount: 1 })).toBe(true);
  expect(hasTradedOnHyperliquid({ referral: untraded, positionsCount: 0 })).toBe(false);
  expect(hasTradedOnHyperliquid({ referral: null, positionsCount: 0 })).toBe(false);
});
