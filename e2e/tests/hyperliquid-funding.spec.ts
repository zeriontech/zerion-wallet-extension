import { expect } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
import { createExtensionTest } from './test';

const extensionTest = createExtensionTest();
const { describe } = extensionTest;

const POSITIONS = {
  data: [
    {
      id: 'usdc-base',
      amount: { currency: 'usd', quantity: '2410.55', value: 2410.55, usdValue: 2410.55 },
      fungible: {
        id: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
        symbol: 'USDC',
        name: 'USD Coin',
        iconUrl: 'https://example.com/usdc.png',
        meta: { price: 1 },
      },
      chain: { id: 'base', name: 'Base', iconUrl: '' },
    },
    {
      id: 'eth-ethereum',
      amount: { currency: 'usd', quantity: '1.5', value: 5120.8, usdValue: 5120.8 },
      fungible: {
        id: 'eth',
        symbol: 'ETH',
        name: 'Ether',
        iconUrl: 'https://example.com/eth.png',
        meta: { price: 3413.87 },
      },
      chain: { id: 'ethereum', name: 'Ethereum', iconUrl: '' },
    },
  ],
  meta: null,
  errors: null,
};

const WALLET_ADDRESS = '0xc3A6672F5c9Ef31E5a086B1C80Ba1Ac73F95Cbb1';

const QUOTE = {
  contractMetadata: {
    id: 'test-bridge',
    name: 'Test Bridge',
    iconUrl: '',
    explorer: null,
  },
  outputAmount: { currency: 'usdc', quantity: '999.2', value: 999.2, usdValue: 999.2 },
  outputAmountAfterFees: { currency: 'usdc', quantity: '999.2', value: 999.2, usdValue: 999.2 },
  minimumOutputAmount: { currency: 'usdc', quantity: '997', value: 997, usdValue: 997 },
  error: null,
  protocolFee: {
    basePercentage: 0,
    percentage: 0,
    fungible: null,
    amount: { currency: 'usdc', quantity: '0.5', value: 0.5, usdValue: 0.5 },
  },
  bridgeFee: {
    fungible: null,
    amount: { currency: 'usdc', quantity: '1.2', value: 1.2, usdValue: 1.2 },
  },
  rate: [],
  networkFee: {
    free: false,
    amount: { currency: 'usd', quantity: '0.8', value: 0.8, usdValue: 0.8 },
    fungible: null,
  },
  transactionApprove: null,
  transactionSwap: {
    evm: {
      type: '0x2',
      from: WALLET_ADDRESS,
      to: '0x00000000000000000000000000000000000000aa',
      nonce: '0x1',
      chainId: '0x2105',
      gas: '0x1',
      gasPrice: null,
      maxFee: '0x1',
      maxPriorityFee: '0x1',
      value: '0x0',
      data: '0x',
      customData: null,
    },
    solana: null,
  },
  intentSwap: null,
  intentApprove: null,
  quoteId: 'quote-1',
  autoSlippage: null,
  finalSlippage: null,
};

async function mockFunding(target: Page | BrowserContext) {
  const quoteRequests: URL[] = [];
  const cors = { 'access-control-allow-origin': '*' };
  await target.route('**/wallet/get-simple-positions/v1*', (route) =>
    route.fulfill({ json: POSITIONS, headers: cors }),
  );
  await target.route('**/transaction/stream-swap-quotes/v3*', (route) => {
    quoteRequests.push(new URL(route.request().url()));
    return route.fulfill({
      status: 200,
      contentType: 'text/event-stream',
      headers: cors,
      body: `event: update\ndata: ${JSON.stringify([QUOTE])}\n\n`,
    });
  });
  return { quoteRequests };
}

const EMPTY_MARGIN = {
  accountValue: '0',
  totalNtlPos: '0',
  totalRawUsd: '0',
  totalMarginUsed: '0',
};

/** A wallet with nothing in perps. A unified account would keep its funds in spot. */
async function mockHyperliquidAccount(
  context: BrowserContext,
  { mode, spotUsdc }: { mode: 'default' | 'unifiedAccount'; spotUsdc: string | null },
) {
  const answers: Record<string, unknown> = {
    perpDexs: [null],
    userAbstraction: mode,
    spotClearinghouseState: {
      balances: spotUsdc
        ? [{ coin: 'USDC', token: 0, total: spotUsdc, hold: '0', entryNtl: '0' }]
        : [],
    },
    clearinghouseState: {
      marginSummary: EMPTY_MARGIN,
      crossMarginSummary: EMPTY_MARGIN,
      withdrawable: '0',
      assetPositions: [],
      time: 0,
    },
  };
  await context.route('https://api.hyperliquid.xyz/info', async (route) => {
    const { type } = route.request().postDataJSON() as { type: string };
    await route.fulfill({ json: answers[type] ?? null });
  });
}

const ENABLE_TRADING = {
  domain: {
    name: 'HyperliquidSignTransaction',
    version: '1',
    chainId: 42161,
    verifyingContract: '0x0000000000000000000000000000000000000000',
  },
  types: { EIP712Domain: [], 'HyperliquidTransaction:ApproveAgent': [] },
  primaryType: 'HyperliquidTransaction:ApproveAgent',
  message: {
    hyperliquidChain: 'Mainnet',
    agentAddress: '0x1111111111111111111111111111111111111111',
    agentName: 'web',
    nonce: 1767225600000,
  },
};

async function signEnableTrading(page: Page, extensionPopupUrl: string) {
  const params = new URLSearchParams({
    origin: 'https://app.hyperliquid.xyz',
    typedDataRaw: JSON.stringify(ENABLE_TRADING),
    method: 'eth_signTypedData_v4',
    windowId: 'e2e-enable-trading',
  });
  await page.goto(`${extensionPopupUrl}#/signTypedData?${params.toString()}`);
  await page.getByRole('button', { name: /^Sign$/ }).click();
}

describe('Hyperliquid funding sheet', () => {
  extensionTest(
    'ranks balances, shows actual fees and opens the deposit route',
    async ({ page, extensionPopupUrl }) => {
      const { quoteRequests } = await mockFunding(page);
      await page.goto(`${extensionPopupUrl}#/hyperliquid/fund`);

      await expect(page.getByText('Fund your Hyperliquid account')).toBeVisible({
        timeout: 30_000,
      });
      await expect(page.getByText('Base')).toBeVisible();
      await expect(page.getByText('Ethereum')).toBeVisible();
      await page.getByRole('textbox').fill('1000');

      await expect(page.getByText('Test Bridge')).toBeVisible({ timeout: 20_000 });
      await expect(page.getByText('Network fee')).toBeVisible();
      await expect(page.getByText('Bridge fee')).toBeVisible();
      await expect(page.getByText('$0.80')).toBeVisible();
      await expect(page.getByText('$1.20')).toBeVisible();
      await expect(page.getByText('Total fees')).toBeVisible();
      await expect(page.getByText('$2.50')).toBeVisible();
      // Percent: the same 0.5% that the deposit page asks for
      expect(quoteRequests.at(-1)?.searchParams.get('slippage')).toBe('0.5');

      await page.getByRole('button', { name: /^Deposit/ }).click();
      await expect(page).toHaveURL(/.*\/perps\/deposit\?.*inputChain=ethereum.*/);

      await page.getByRole('button', { name: 'Dismiss onboarding' }).click();
      await expect(page.getByText('Network Fee')).toBeVisible({ timeout: 20_000 });
      await page.getByText('Details', { exact: true }).click();
      await expect(page.getByText('Provider')).toBeVisible();
      await expect(page.getByText('Test Bridge')).toBeVisible();
      await expect(page.getByText('Zerion Fee')).toBeVisible();
      await expect(page.getByText('Free')).toBeVisible();
    },
  );

  extensionTest(
    'opens after Enable trading for a wallet with no funds on Hyperliquid',
    async ({ page, context, extensionPopupUrl }) => {
      await mockFunding(context);
      await mockHyperliquidAccount(context, { mode: 'default', spotUsdc: null });

      const fundingWindowPromise = context.waitForEvent('page', { timeout: 30_000 });
      await signEnableTrading(page, extensionPopupUrl);
      const fundingPage = await fundingWindowPromise;

      expect(fundingPage.url()).toContain('/hyperliquid/fund');
      await expect(fundingPage.getByText('Fund your Hyperliquid account')).toBeVisible({
        timeout: 30_000,
      });
      await expect(fundingPage.getByText('USDC', { exact: true }).first()).toBeVisible();

      // The wallet remembers the offer, and a site that isn't connected must not see for whom
      await context.route('https://example.org/', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<!doctype html><body>Site</body>' }),
      );
      await page.goto('https://example.org/');
      const readableBySites = await page.evaluate(() => {
        const { ethereum } = globalThis as unknown as {
          ethereum: { request: (request: { method: string }) => Promise<unknown> };
        };
        return ethereum.request({ method: 'wallet_getGlobalPreferences' });
      });
      expect(JSON.stringify(readableBySites).toLowerCase()).not.toContain(
        WALLET_ADDRESS.toLowerCase(),
      );
    },
  );

  extensionTest(
    'stays closed for a unified account with funds',
    async ({ page, context, extensionPopupUrl }) => {
      await mockHyperliquidAccount(context, { mode: 'unifiedAccount', spotUsdc: '250' });
      await signEnableTrading(page, extensionPopupUrl);
      await page.waitForTimeout(3000);
      expect(context.pages().map((item) => item.url())).not.toContainEqual(
        expect.stringContaining('/hyperliquid/fund'),
      );
    },
  );
});
