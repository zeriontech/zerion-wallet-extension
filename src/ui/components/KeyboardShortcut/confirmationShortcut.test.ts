import { CONFIRMATION_SHORTCUT_DELAY, isConfirmationKeyPress } from './confirmationShortcut';

describe('keyboard shortcut that confirms a request', () => {
  test('a key that is held down does not confirm', () => {
    expect(isConfirmationKeyPress({ repeat: true, activeSince: 0, now: 60_000 })).toBe(false);
  });

  test.each([0, 1, 100, CONFIRMATION_SHORTCUT_DELAY - 1])(
    'a key pressed %d ms after the request appeared does not confirm',
    (elapsed) => {
      expect(
        isConfirmationKeyPress({ repeat: false, activeSince: 1000, now: 1000 + elapsed }),
      ).toBe(false);
    },
  );

  test.each([CONFIRMATION_SHORTCUT_DELAY, CONFIRMATION_SHORTCUT_DELAY + 1, 60_000])(
    'a new key press %d ms after the request appeared confirms',
    (elapsed) => {
      expect(
        isConfirmationKeyPress({ repeat: false, activeSince: 1000, now: 1000 + elapsed }),
      ).toBe(true);
    },
  );

  test('the delay is long enough to notice a new window', () => {
    expect(CONFIRMATION_SHORTCUT_DELAY).toBeGreaterThanOrEqual(500);
  });
});
