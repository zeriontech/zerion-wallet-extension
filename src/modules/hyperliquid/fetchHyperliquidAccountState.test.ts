import { fetchHyperliquidAccountState } from './fetchHyperliquidAccountState';

const ADDRESS = '0xc3A6672F5c9Ef31E5a086B1C80Ba1Ac73F95Cbb1';

function perpState(accountValue: string, positions: { coin: string; marginUsed: string }[] = []) {
  return {
    marginSummary: { accountValue },
    withdrawable: '0',
    assetPositions: positions.map((position) => ({ type: 'oneWay', position })),
  };
}

const usdc = (total: string) => ({ balances: [{ coin: 'USDC', token: 0, total, hold: '0' }] });

/** Answers Hyperliquid's info endpoint; a missing answer is a failed request */
function mockInfo(answers: Record<string, unknown>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: { body: string }) => {
      const { type, dex } = JSON.parse(init.body) as { type: string; dex?: string };
      const key = dex ? `${type}:${dex}` : type;
      return key in answers
        ? { ok: true, json: async () => answers[key] }
        : { ok: false, json: async () => null };
    }),
  );
}

describe('fetchHyperliquidAccountState', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('adds up every DEX and puts the largest position first', async () => {
    mockInfo({
      perpDexs: [null, { name: 'xyz' }],
      spotClearinghouseState: { balances: [] },
      userAbstraction: 'default',
      clearinghouseState: perpState('100', [{ coin: 'ETH', marginUsed: '10' }]),
      'clearinghouseState:xyz': perpState('50', [{ coin: 'xyz:NVDA', marginUsed: '40' }]),
    });
    const state = await fetchHyperliquidAccountState(ADDRESS);
    expect(state).toMatchObject({ accountValue: 150, hasSpotBalance: false });
    expect(state?.positions.map((position) => position.coin)).toEqual(['xyz:NVDA', 'ETH']);
  });

  test('finds the funds of a unified account in spot', async () => {
    mockInfo({
      perpDexs: [null],
      spotClearinghouseState: usdc('250'),
      userAbstraction: 'unifiedAccount',
      clearinghouseState: perpState('0'),
    });
    expect((await fetchHyperliquidAccountState(ADDRESS))?.accountValue).toBe(250);
  });

  test('sees tokens that sit in the spot side of a classic account', async () => {
    mockInfo({
      perpDexs: [null],
      spotClearinghouseState: usdc('250'),
      userAbstraction: 'default',
      clearinghouseState: perpState('0'),
    });
    expect(await fetchHyperliquidAccountState(ADDRESS)).toMatchObject({
      accountValue: 0,
      hasSpotBalance: true,
    });
  });

  test('is unknown, not empty, when a request that matters fails', async () => {
    const answers = {
      perpDexs: [null],
      spotClearinghouseState: usdc('250'),
      userAbstraction: 'unifiedAccount',
      clearinghouseState: perpState('0'),
    };
    for (const failed of Object.keys(answers) as (keyof typeof answers)[]) {
      const { [failed]: _, ...rest } = answers;
      mockInfo(rest);
      expect(await fetchHyperliquidAccountState(ADDRESS)).toBeNull();
    }
  });
});
