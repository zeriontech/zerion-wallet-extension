import {
  getPromptSuppression,
  recordPromptDismissed,
  recordPromptShown,
  type PromptHistory,
} from './promptHistory';

const DAY = 1000 * 60 * 60 * 24;
const NOW = 1_800_000_000_000;
const ADDRESS = '0xc3A6672F5c9Ef31E5a086B1C80Ba1Ac73F95Cbb1';
const referral = { address: ADDRESS, kind: 'referral' } as const;
const trade = { address: ADDRESS, kind: 'trade' } as const;

describe('prompt history', () => {
  test('allows a prompt that was never shown', () => {
    expect(getPromptSuppression({}, referral, NOW)).toBeNull();
  });

  test('repeats the referral after 7 days and the trading prompt after 14', () => {
    const history = recordPromptShown(recordPromptShown({}, referral, NOW), trade, NOW);
    expect(getPromptSuppression(history, referral, NOW + 7 * DAY - 1)).toBe('prompted_recently');
    expect(getPromptSuppression(history, referral, NOW + 7 * DAY)).toBeNull();
    expect(getPromptSuppression(history, trade, NOW + 14 * DAY - 1)).toBe('prompted_recently');
    expect(getPromptSuppression(history, trade, NOW + 14 * DAY)).toBeNull();
  });

  test('stops for good after three dismissals of the same prompt', () => {
    let history: PromptHistory = {};
    for (let visit = 0; visit < 3; visit++) {
      const now = NOW + visit * 30 * DAY;
      expect(getPromptSuppression(history, referral, now)).toBeNull();
      history = recordPromptDismissed(recordPromptShown(history, referral, now), referral, now);
    }
    expect(getPromptSuppression(history, referral, NOW + 1000 * DAY)).toBe('dismissed_too_often');
    expect(getPromptSuppression(history, trade, NOW)).toBeNull();
  });

  test('keeps wallets apart, whatever the case of the address', () => {
    const history = recordPromptShown({}, referral, NOW);
    expect(getPromptSuppression(history, { ...referral, address: '0xother' }, NOW)).toBeNull();
    expect(
      getPromptSuppression(history, { ...referral, address: ADDRESS.toLowerCase() }, NOW),
    ).toBe('prompted_recently');
  });

  test('treats a timestamp in the future as recent', () => {
    const history = recordPromptShown({}, referral, NOW + 60 * DAY);
    expect(getPromptSuppression(history, referral, NOW)).toBe('prompted_recently');
  });
});
