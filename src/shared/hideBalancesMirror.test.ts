import { mirrorHideBalances, shouldHideBalances } from './hideBalancesMirror';

const storage = vi.hoisted(() => new Map<string, unknown>());

vi.mock('src/background/webapis/storage', () => ({
  BrowserStorage: {
    get: async (key: string) => storage.get(key),
    set: async (key: string, value: unknown) => {
      storage.set(key, value);
    },
  },
}));

describe('hide balances mirror', () => {
  test('follows the setting, and hides until the setting is known', async () => {
    expect(await shouldHideBalances()).toBe(true);
    await mirrorHideBalances(false);
    expect(await shouldHideBalances()).toBe(false);
    await mirrorHideBalances(true);
    expect(await shouldHideBalances()).toBe(true);
  });
});
