import { expect } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
import { captureApprovalWindow } from 'e2e/fixtures/pages/dapp/approval-window';
import { createExtensionTest } from './test';

const extensionTest = createExtensionTest();
const { describe } = extensionTest;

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

const OTHER_REFERRER = { referrer: '0x00000000000000000000000000000000000000bb', code: 'OTHER' };

const BTC_LONG = {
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
  promptsEnabled?: boolean;
}

/** Answers for the site, Hyperliquid's API and the remote config, in pages and in the worker */
async function mockHyperliquid(
  context: BrowserContext,
  { referredBy = null, positions = [], promptsEnabled = true }: Account = {},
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
        extension_hyperliquid_referral_prompt_enabled: promptsEnabled,
        extension_hyperliquid_trade_prompt_enabled: promptsEnabled,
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
    referral: { referredBy, cumVlm: '1000.0' },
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

async function openConnectedSite(context: BrowserContext, page: Page) {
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

describe('Hyperliquid prompts', () => {
  extensionTest('adds the referral code from the card on the site', async ({ context, page }) => {
    const { exchangeRequests } = await mockHyperliquid(context);
    const card = await openConnectedSite(context, page);
    await expect(card.getByText('Pay 4% less on Hyperliquid fees')).toBeVisible({
      timeout: 30_000,
    });

    // Cancelling in the signing window brings the offer back
    const cancelled = await captureApprovalWindow(context, () =>
      card.getByRole('button', { name: 'Add code' }).click(),
    );
    await expect(cancelled.dialog).toContainText('Set referral code', { timeout: 30_000 });
    await expect(cancelled.dialog).toContainText('referral code ZERIONAPP');
    await cancelled.rejectSignature();
    await expect(card.getByRole('button', { name: 'Add code' })).toBeEnabled();
    expect(exchangeRequests).toHaveLength(0);

    const signing = await captureApprovalWindow(context, () =>
      card.getByRole('button', { name: 'Add code' }).click(),
    );
    await signing.approveSignature();
    await expect(card.getByText('Code added')).toBeVisible({ timeout: 30_000 });
    expect(exchangeRequests).toHaveLength(1);
    expect(exchangeRequests[0]).toMatchObject({
      action: { type: 'setReferrer', code: 'ZERIONAPP' },
    });
  });

  extensionTest(
    'offers a wallet with a referrer its open position once per session',
    async ({ context, page }) => {
      await mockHyperliquid(context, { referredBy: OTHER_REFERRER, positions: [BTC_LONG] });
      const card = await openConnectedSite(context, page);
      await expect(card.getByText('Trade in Zerion')).toBeVisible({ timeout: 30_000 });
      await expect(card.getByText('Long · 5x')).toBeVisible();
      await expect(card.getByText('+6.72% ($182.43)')).toBeVisible();

      await card.getByRole('button', { name: 'Not now' }).click();
      await expect(card).toHaveCount(0);
      await page.reload();
      await page.waitForTimeout(5000);
      await expect(card).toHaveCount(0);
    },
  );

  extensionTest('shows no card while the remote switches are off', async ({ context, page }) => {
    await mockHyperliquid(context, { promptsEnabled: false });
    const card = await openConnectedSite(context, page);
    await page.waitForTimeout(5000);
    await expect(card).toHaveCount(0);
  });

  extensionTest(
    'adds the referral code from the Perps tab, without the explainer',
    async ({ context, page, extensionPopupUrl }) => {
      const { exchangeRequests } = await mockHyperliquid(context);
      await page.goto(`${extensionPopupUrl}#/overview/perps`);
      await expect(page.getByText('Pay 4% less on fees')).toBeVisible({ timeout: 30_000 });
      await expect(page.getByText('Perpetual Futures')).toHaveCount(0);

      await page.getByRole('button', { name: 'Add code' }).click();
      await expect(page.getByText('Code added')).toBeVisible();
      await expect(page.getByText('Pay 4% less on fees')).toHaveCount(0);
      expect(exchangeRequests).toHaveLength(1);
    },
  );

  extensionTest(
    'names the discount on the first order only',
    async ({ context, page, extensionPopupUrl }) => {
      const orderUrl = `${extensionPopupUrl}#/perps/BTC/trade?mode=open&side=long`;
      await mockHyperliquid(context);
      await page.goto(orderUrl);
      await expect(page.getByText('4% off Hyperliquid fees')).toBeVisible({ timeout: 30_000 });

      await mockHyperliquid(context, { referredBy: OTHER_REFERRER });
      await page.reload();
      await expect(page.getByText('Order size')).toBeVisible({ timeout: 30_000 });
      await page.waitForTimeout(2000);
      await expect(page.getByText('4% off Hyperliquid fees')).toHaveCount(0);
    },
  );
});
