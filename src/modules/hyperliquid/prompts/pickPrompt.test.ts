import type { PerpReferral } from '../api/requests/perp-referral.types';
import type { PerpPosition } from '../api/requests/perp-clearinghouse-state.types';
import { hasTradedOnHyperliquid, pickPrompt } from './pickPrompt';

const NO_REFERRER: PerpReferral = { referredBy: null };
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
  test('puts our code first for a wallet with funds and no referrer', () => {
    expect(pick()).toEqual({ kind: 'referral', code: 'ZERIONAPP' });
  });

  test.each(['OTHER', 'ZERIONAPP'])(
    'offers trading, with the open position, to a wallet that has the code %s',
    (code) => {
      const referral = { referredBy: { referrer: '0xbb', code } };
      expect(pick({ referral })).toEqual({ kind: 'trade', position: POSITION });
      const account = { accountValue: 100, positions: [] };
      expect(pick({ referral, account })).toEqual({ kind: 'trade', position: null });
    },
  );

  test('offers trading to a wallet with nothing on Hyperliquid yet', () => {
    const account = { accountValue: 0, positions: [] };
    expect(pick({ account })).toEqual({ kind: 'trade', position: null });
  });

  test('offers nothing when the wallet cannot sign or its account is unknown', () => {
    expect(pick({ canSign: false })).toEqual({ kind: null, reason: 'cannot_sign' });
    expect(pick({ referral: null })).toEqual({ kind: null, reason: 'referral_unavailable' });
    expect(pick({ account: null })).toEqual({ kind: null, reason: 'no_known_funds' });
    const referral = { referredBy: { referrer: '0xbb', code: 'OTHER' } };
    expect(pick({ referral, account: null })).toEqual({ kind: null, reason: 'already_referred' });
  });
});

test('hasTradedOnHyperliquid counts past volume and open positions', () => {
  const traded: PerpReferral = { referredBy: null, cumVlm: '12.5' };
  const untraded: PerpReferral = { referredBy: null, cumVlm: '0.0' };
  expect(hasTradedOnHyperliquid({ referral: traded, positionsCount: 0 })).toBe(true);
  expect(hasTradedOnHyperliquid({ referral: untraded, positionsCount: 1 })).toBe(true);
  expect(hasTradedOnHyperliquid({ referral: untraded, positionsCount: 0 })).toBe(false);
  expect(hasTradedOnHyperliquid({ referral: null, positionsCount: 0 })).toBe(false);
});
