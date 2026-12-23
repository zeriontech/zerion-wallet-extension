import type { BrowserContext, Page } from '@playwright/test';
import { captureApprovalWindow } from 'e2e/fixtures/pages/dapp/approval-window';

const SITE_URL = 'https://app.hyperliquid.xyz/trade/BTC';

const PERPS_CONFIG = {
  builderAddress: '0x00000000000000000000000000000000000000aa',
  builderFee: 40,
  builderFeePremium: 20,
  referralCode: 'ZERIONAPP',
  maxApproveBuilderFee: '0.1%',
  maxApproveBuilderFeeInteger: 100,
  withdrawalFeeUsd: 1,
  minimumPositionSizeUsd: 10,
  supportedCollateralTokens: [0],
  supportedDexes: [],
  tokenizedAssetDexes: [],
};

export const OTHER_REFERRER = {
  referrer: '0x00000000000000000000000000000000000000bb',
  code: 'OTHER',
};

export const BTC_LONG = {
  type: 'oneWay',
  position: {
    coin: 'BTC',
    szi: '0.1412',
    entryPx: '96120',
    positionValue: '13754.57',
    leverage: { type: 'cross', value: 5 },
    marginUsed: '2896.86',
    unrealizedPnl: '182.43',
    returnOnEquity: '0.0672',
    liquidationPx: '77869',
    maxLeverage: 40,
    cumFunding: { allTime: '0', sinceChange: '0', sinceOpen: '0' },
  },
};

interface Account {
  referredBy?: typeof OTHER_REFERRER | null;
  positions?: (typeof BTC_LONG)[];
  /** All-time Hyperliquid volume */
  volume?: string;
  promptsEnabled?: { referral?: boolean; trade?: boolean };
}

/** Answers for the site, Hyperliquid's API and the remote config, in pages and in the worker */
export async function mockHyperliquid(
  context: BrowserContext,
  {
    referredBy = null,
    positions = [],
    volume = '0.0',
    promptsEnabled = { referral: true },
  }: Account = {},
) {
  const exchangeRequests: unknown[] = [];
  await context.route('https://app.hyperliquid.xyz/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><body>Hyperliquid</body>' }),
  );
  await context.route('https://proxy.zerion.io/remote-config**', async (route) => {
    const keys = new URL(route.request().url()).searchParams.getAll('key');
    if (!keys.includes('hyperliquid_perps_config')) {
      await route.continue();
      return;
    }
    await route.fulfill({
      json: {
        hyperliquid_perps_config: PERPS_CONFIG,
        extension_hyperliquid_referral_prompt_enabled: promptsEnabled.referral === true,
        extension_hyperliquid_trade_prompt_enabled: promptsEnabled.trade === true,
      },
    });
  });
  const marginSummary = {
    accountValue: '250',
    totalNtlPos: '0',
    totalRawUsd: '0',
    totalMarginUsed: '0',
  };
  const answers: Record<string, unknown> = {
    referral: { referredBy, cumVlm: volume },
    perpDexs: [null],
    userAbstraction: 'default',
    spotClearinghouseState: { balances: [] },
    clearinghouseState: {
      marginSummary,
      crossMarginSummary: marginSummary,
      withdrawable: '250',
      assetPositions: positions,
      time: 0,
    },
    userFees: { userCrossRate: '0.00045', userAddRate: '0.00015', activeReferralDiscount: '0' },
    metaAndAssetCtxs: [
      { universe: [{ name: 'BTC', szDecimals: 5, maxLeverage: 40 }] },
      [{ markPx: '97412', prevDayPx: '95670', dayNtlVlm: '1940000000', funding: '0.0000125' }],
    ],
  };
  await context.route('https://api.hyperliquid.xyz/info', async (route) => {
    const { type } = route.request().postDataJSON() as { type: string };
    await route.fulfill({ json: answers[type] ?? null });
  });
  await context.route('https://api.hyperliquid.xyz/exchange', async (route) => {
    exchangeRequests.push(route.request().postDataJSON());
    await route.fulfill({ json: { status: 'ok', response: { type: 'default' } } });
  });
  return { exchangeRequests };
}

export async function openConnectedSite(context: BrowserContext, page: Page) {
  await page.goto(SITE_URL);
  const approval = await captureApprovalWindow(context, async () => {
    await page.evaluate(() => {
      const { ethereum } = globalThis as unknown as {
        ethereum: { request: (request: { method: string }) => Promise<unknown> };
      };
      ethereum.request({ method: 'eth_requestAccounts' }).catch(() => null);
    });
  });
  await approval.approveConnect();
  return page.getByRole('region', { name: 'Zerion' });
}
