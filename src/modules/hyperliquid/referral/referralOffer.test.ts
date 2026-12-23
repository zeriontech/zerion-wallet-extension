import type { PerpReferral } from '../api/requests/perp-referral.types';
import { getReferralOffer, normalizeReferralCode } from './referralOffer';

const NO_REFERRER: PerpReferral = { referredBy: null };

function offer(overrides: Partial<Parameters<typeof getReferralOffer>[0]> = {}) {
  return getReferralOffer({
    canSign: true,
    referralCode: 'ZERIONAPP',
    referral: NO_REFERRER,
    accountValue: 100,
    ...overrides,
  });
}

describe('getReferralOffer', () => {
  test('offers our code to a wallet with funds and no referrer', () => {
    expect(offer()).toEqual({ code: 'ZERIONAPP', reason: null });
  });

  test.each(['OTHER', 'ZERIONAPP'])('offers nothing to a wallet that has the code %s', (code) => {
    const referral = { referredBy: { referrer: '0xbb', code } };
    expect(offer({ referral })).toEqual({ code: null, reason: 'already_referred' });
  });

  test('offers nothing to a wallet without funds, or whose funds are unknown', () => {
    expect(offer({ accountValue: 0 }).reason).toBe('no_known_funds');
    expect(offer({ accountValue: null }).reason).toBe('no_known_funds');
  });

  test('offers nothing to a wallet that cannot sign perps in our app', () => {
    expect(offer({ canSign: false }).reason).toBe('cannot_sign');
  });

  test('does not read a failed request as "no referrer"', () => {
    expect(offer({ referral: null }).reason).toBe('referral_unavailable');
  });

  test('never invents a code', () => {
    expect(offer({ referralCode: undefined }).reason).toBe('no_referral_code');
    expect(offer({ referralCode: '  ' }).reason).toBe('no_referral_code');
  });
});

test('normalizeReferralCode trims and rejects codes Hyperliquid would not accept', () => {
  expect(normalizeReferralCode(' ZERIONAPP ')).toBe('ZERIONAPP');
  expect(normalizeReferralCode('A'.repeat(21))).toBeNull();
  expect(normalizeReferralCode(null)).toBeNull();
});
