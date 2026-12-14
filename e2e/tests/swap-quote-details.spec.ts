import { expect } from '@playwright/test';
import type { BrowserContext, Page, Route } from '@playwright/test';
import { testWallets } from 'e2e/fixtures/constants';
import { createExtensionTest } from './test';

const test = createExtensionTest();

const ETH_CHAIN = 'ethereum';
const USDC = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';

function fungible(id: string, symbol: string, price: number) {
  return {
    id,
    name: symbol,
    symbol,
    implementations: {
      [ETH_CHAIN]: { address: id === 'eth' ? null : USDC, decimals: 18 },
    },
    iconUrl: null,
    verified: true,
    new: false,
    meta: { price, circulatingSupply: null, totalSupply: null, marketCap: null },
  };
}

function position(fungibleId: string, symbol: string, price: number) {
  return {
    id: `${fungibleId}-${ETH_CHAIN}`,
    amount: { currency: 'usd', quantity: '1', value: price, usdValue: price },
    fungible: fungible(fungibleId, symbol, price),
    chain: { id: ETH_CHAIN, name: ETH_CHAIN, iconUrl: '' },
  };
}

/** A v3 quote in auto mode: `slippage` is the applied percent, v2 fields are null. */
function quote(slippage: number) {
  const amount = { currency: 'usd', quantity: '2', value: 2, usdValue: 2 };
  return {
    contractMetadata: { id: 'test', name: 'Test', iconUrl: '', explorer: null },
    outputAmount: amount,
    outputAmountAfterFees: amount,
    minimumOutputAmount: amount,
    error: null,
    protocolFee: {
      basePercentage: 0,
      percentage: 0,
      fungible: null,
      amount: { currency: 'usd', quantity: '0', value: 0, usdValue: 0 },
    },
    bridgeFee: null,
    rate: [{ value: 2000, symbol: 'ETH' }],
    time: null,
    networkFee: {
      free: false,
      amount: { currency: 'usd', quantity: '0.0001', value: 3, usdValue: 3 },
      fungible: null,
    },
    transactionApprove: null,
    transactionSwap: {
      evm: {
        type: '0x2',
        from: testWallets.alice.address,
        to: testWallets.alice.address,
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
    finalSlippage: null,
    slippage,
  };
}

async function setupRoutes({
  context,
  appliedSlippage,
}: {
  context: BrowserContext;
  appliedSlippage: number;
}) {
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
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [position('eth', 'ETH', 2000), position(USDC, 'USDC', 1)],
        meta: null,
        errors: null,
      }),
    });
  });

  await context.route('**/transaction/stream-swap-quotes/v3*', async (route: Route) => {
    await route.fulfill({
      status: 200,
      contentType: 'text/event-stream',
      body: `data: ${JSON.stringify([quote(appliedSlippage)])}\n\nevent: end\ndata: {}\n\n`,
    });
  });
}

async function openSwap(page: Page, extensionPopupUrl: string) {
  await page.setViewportSize({ width: 440, height: 700 });
  const params = new URLSearchParams({
    inputChain: ETH_CHAIN,
    inputFungibleId: 'eth',
    inputAmount: '0.001',
    outputChain: ETH_CHAIN,
    outputFungibleId: USDC,
  });
  await page.goto(`${extensionPopupUrl}#/swap-form?${params}`);
  await expect(page.getByText('Network Fee', { exact: true }).last()).toBeVisible({
    timeout: 30_000,
  });
  const continueButton = page.getByRole('button', { name: 'Continue' });
  if (await continueButton.count()) {
    await continueButton.click();
  }
  await expect(continueButton).toHaveCount(0);
}

async function expandDetails(page: Page) {
  await page.getByText('Details', { exact: true }).click();
}

for (const appliedSlippage of [2, 0.5]) {
  test(`Auto slippage value ${appliedSlippage}% stays in the expanded details`, async ({
    context,
    page,
    extensionPopupUrl,
  }) => {
    await setupRoutes({ context, appliedSlippage });
    await openSwap(page, extensionPopupUrl);

    // The value must not promote or hide the row: collapsed details have no
    // slippage row, whatever the applied percent is.
    await expect(page.getByText('Slippage', { exact: true })).toHaveCount(0);

    await expandDetails(page);
    const row = page.getByRole('button').filter({ hasText: 'Slippage' });
    await expect(row).toContainText(`Auto \u00b7 ${appliedSlippage}%`);

    // The row still opens the slippage picker.
    await row.click();
    await expect(page.getByRole('dialog')).toContainText('Slippage');
    await expect(page.getByRole('dialog')).toContainText('Auto');
  });
}
