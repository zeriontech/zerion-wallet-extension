import { expect } from '@playwright/test';
import type { BrowserContext, Page, Route } from '@playwright/test';
import { testWallets } from 'e2e/fixtures/constants';
import { createExtensionTest } from './test';

const test = createExtensionTest();

const ETH_CHAIN = 'ethereum';
const RECIPIENT = '0xea79c0adb4f9d249770a8752fc6c0020999c52a0';

function fungible(id: string, symbol: string, price: number) {
  return {
    id,
    name: symbol,
    symbol,
    implementations: { [ETH_CHAIN]: { address: null, decimals: 18 } },
    iconUrl: null,
    verified: true,
    new: false,
    meta: {
      price,
      circulatingSupply: null,
      totalSupply: null,
      marketCap: null,
    },
  };
}

function position(fungibleId: string, symbol: string, price: number, quantity: string) {
  return {
    id: `${fungibleId}-${ETH_CHAIN}`,
    amount: {
      currency: 'usd',
      quantity,
      value: Number(quantity) * price,
      usdValue: Number(quantity) * price,
    },
    fungible: fungible(fungibleId, symbol, price),
    chain: { id: ETH_CHAIN, name: ETH_CHAIN, iconUrl: '' },
  };
}

function quote(outputQuantity: string) {
  const amount = (quantity: string) => ({
    currency: 'usd',
    quantity,
    value: Number(quantity),
    usdValue: Number(quantity),
  });
  return {
    contractMetadata: {
      id: 'test-ethereum',
      name: 'Test',
      iconUrl: '',
      explorer: null,
    },
    outputAmount: amount(outputQuantity),
    outputAmountAfterFees: amount(outputQuantity),
    minimumOutputAmount: amount(outputQuantity),
    error: null,
    protocolFee: {
      basePercentage: 0,
      percentage: 0,
      fungible: null,
      amount: amount('0'),
    },
    bridgeFee: null,
    rate: [{ value: 2000, symbol: 'ETH' }],
    time: null,
    networkFee: {
      free: false,
      amount: amount('0.0001'),
      fungible: null,
    },
    transactionApprove: null,
    transactionSwap: {
      evm: {
        type: '0x2',
        from: testWallets.alice.address,
        to: RECIPIENT,
        nonce: '0x0',
        chainId: '0x1',
        gas: '0x5208',
        gasPrice: null,
        maxFee: '0x6fc23ac00',
        maxPriorityFee: '0x77359400',
        value: '0x0',
        data: '0x',
        customData: null,
      },
      solana: null,
    },
    autoSlippage: null,
    finalSlippage: 0.5,
  };
}

async function setupRoutes({ context }: { context: BrowserContext }) {
  const counts = { quote: 0, simulation: 0 };

  await context.route('**/chain/get-gas-prices/v1*', async (route: Route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          average: {
            classic: null,
            eip1559: {
              maxFee: 20_000_000_000,
              priorityFee: 1_000_000_000,
              baseFee: 15_000_000_000,
            },
            optimistic: null,
            eta: 60,
          },
          fast: {
            classic: null,
            eip1559: {
              maxFee: 30_000_000_000,
              priorityFee: 2_000_000_000,
              baseFee: 15_000_000_000,
            },
            optimistic: null,
            eta: 15,
          },
        },
        errors: null,
        meta: null,
      }),
    });
  });

  await context.route('**/wallet/get-simple-positions/v1*', async (route: Route) => {
    const data = [position('eth', 'ETH', 2000, '1'), position('usdc', 'USDC', 1, '0')];
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data, meta: null, errors: null }),
    });
  });

  // Every response is the same provider; only the amount changes, so the
  // refetch replaces the selected quote object without switching providers.
  await context.route('**/transaction/stream-swap-quotes/v3*', async (route: Route) => {
    counts.quote += 1;
    const body = `data: ${JSON.stringify([quote(counts.quote === 1 ? '2' : '2.01')])}\n\nevent: end\ndata: {}\n\n`;
    await route.fulfill({
      status: 200,
      contentType: 'text/event-stream',
      body,
    });
  });

  // No interpreted action, no warnings → the "Transaction Unverified" card and
  // a blocked auto-sign, exactly the state QA saw before a quote refresh.
  await context.route('**/wallet/simulate-transactions/v1*', async (route: Route) => {
    counts.simulation += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: { action: null, warnings: [] } }),
    });
  });

  return counts;
}

async function openSwap(page: Page, extensionPopupUrl: string) {
  await page.setViewportSize({ width: 440, height: 700 });
  const params = new URLSearchParams({
    inputChain: ETH_CHAIN,
    inputFungibleId: 'eth',
    inputAmount: '0.001',
    outputChain: ETH_CHAIN,
    outputFungibleId: 'usdc',
  });
  await page.goto(`${extensionPopupUrl}#/swap-form?${params}`);
  await expect(page.getByText('Network Fee', { exact: true }).last()).toBeVisible({
    timeout: 30_000,
  });
  const onboarding = page.getByRole('button', { name: 'Continue' });
  if (await onboarding.count()) {
    await onboarding.click();
  }
}

test('a quote refresh resets the security check and the next tap simulates again', async ({
  context,
  page,
  extensionPopupUrl,
}) => {
  const counts = await setupRoutes({ context });
  await openSwap(page, extensionPopupUrl);

  const unverified = page.getByText('Transaction Unverified', { exact: true });
  const swapButton = page.getByRole('button', { name: 'Swap Now' });

  // First tap: the button onboarding gate, then a simulation that returns no
  // interpretable action.
  await swapButton.click();
  await page.getByRole('button', { name: 'Continue Swap' }).click();
  await expect(page.getByRole('button', { name: 'Continue Swap' })).toBeHidden();
  await expect.poll(() => counts.simulation, { timeout: 15_000 }).toBe(1);
  await expect(unverified).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm Swap' })).toBeVisible();

  // The 20s quote refetch replaces the selected quote with one from the same
  // provider. The verdict belongs to the previous quote, so it must reset.
  const secondQuote = page.waitForRequest('**/transaction/stream-swap-quotes/v3*', {
    timeout: 45_000,
  });
  await secondQuote;
  await expect(unverified).toBeHidden({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'Confirm Swap' })).toHaveCount(0);
  await expect(swapButton).toBeVisible();

  // Next tap runs a fresh simulation for the refreshed quote instead of
  // signing with the stale one.
  await swapButton.click();
  await expect.poll(() => counts.simulation, { timeout: 15_000 }).toBe(2);
  await expect(unverified).toBeVisible();
});
