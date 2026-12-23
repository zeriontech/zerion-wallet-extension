import { readFundingPromptedAt, saveFundingPromptedAt } from './fundingPromptStorage';

const storage = vi.hoisted(() => new Map<string, unknown>());

vi.mock('src/background/webapis/storage', () => ({
  BrowserStorage: {
    get: async (key: string) => storage.get(key),
    set: async (key: string, value: unknown) => {
      storage.set(key, value);
    },
  },
}));

const FIRST = '0xc3A6672F5c9Ef31E5a086B1C80Ba1Ac73F95Cbb1';
const SECOND = '0x00000000000000000000000000000000000000aa';

describe('funding prompt storage', () => {
  beforeEach(() => storage.clear());

  test('remembers each wallet on its own, whatever the address casing', async () => {
    expect(await readFundingPromptedAt(FIRST)).toBeNull();
    await saveFundingPromptedAt(FIRST, 1);
    await saveFundingPromptedAt(SECOND, 2);
    expect(await readFundingPromptedAt(FIRST.toLowerCase())).toBe(1);
    expect(await readFundingPromptedAt(SECOND)).toBe(2);
  });
});
