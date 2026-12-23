import {
  getPromptSuppression,
  recordPromptDismissed,
  recordPromptShown,
  type PromptHistory,
} from './promptHistory';

const DAY = 1000 * 60 * 60 * 24;
const NOW = 1_800_000_000_000;
const ADDRESS = '0xc3A6672F5c9Ef31E5a086B1C80Ba1Ac73F95Cbb1';

describe('prompt history', () => {
  test('allows a prompt that was never shown', () => {
    expect(getPromptSuppression('referral', {}, ADDRESS, NOW)).toBeNull();
  });

  test('repeats the trading prompt after 14 days', () => {
    const history = recordPromptShown({}, ADDRESS, NOW);
    const suppressionAt = (now: number) => getPromptSuppression('trade', history, ADDRESS, now);
    expect(suppressionAt(NOW + 14 * DAY - 1)).toBe('prompted_recently');
    expect(suppressionAt(NOW + 14 * DAY)).toBeNull();
  });

  test('repeats the referral prompt after 7 days', () => {
    const history = recordPromptShown({}, ADDRESS, NOW);
    expect(getPromptSuppression('referral', history, ADDRESS, NOW + 7 * DAY - 1)).toBe(
      'prompted_recently',
    );
    expect(getPromptSuppression('referral', history, ADDRESS, NOW + 7 * DAY)).toBeNull();
  });

  test('stops for good after three dismissals', () => {
    let history: PromptHistory = {};
    for (let visit = 0; visit < 3; visit++) {
      const now = NOW + visit * 30 * DAY;
      expect(getPromptSuppression('referral', history, ADDRESS, now)).toBeNull();
      history = recordPromptDismissed(recordPromptShown(history, ADDRESS, now), ADDRESS, now);
    }
    expect(getPromptSuppression('referral', history, ADDRESS, NOW + 1000 * DAY)).toBe(
      'dismissed_too_often',
    );
  });

  test('keeps wallets apart, whatever the case of the address', () => {
    const history = recordPromptShown({}, ADDRESS, NOW);
    expect(getPromptSuppression('referral', history, '0xother', NOW)).toBeNull();
    expect(getPromptSuppression('referral', history, ADDRESS.toLowerCase(), NOW)).toBe(
      'prompted_recently',
    );
  });

  test('treats a timestamp in the future as recent', () => {
    const history = recordPromptShown({}, ADDRESS, NOW + 60 * DAY);
    expect(getPromptSuppression('referral', history, ADDRESS, NOW)).toBe('prompted_recently');
  });
});
