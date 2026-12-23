import { expect } from '@playwright/test';
import type { BrowserContext } from '@playwright/test';
import {
  BTC_LONG,
  mockHyperliquid,
  openConnectedSite,
  OTHER_REFERRER,
} from 'e2e/fixtures/hyperliquid';
import { captureApprovalWindow } from 'e2e/fixtures/pages/dapp/approval-window';
import { createExtensionTest } from './test';

const extensionTest = createExtensionTest();
const { describe } = extensionTest;

const promptsEnabled = { referral: true, trade: true };

/** Playwright does not list the side panel among the pages, so ask the browser */
async function expectSidePanelAt(context: BrowserContext, route: string) {
  const [worker] = context.serviceWorkers();
  await expect
    .poll(
      () =>
        worker.evaluate(async () => {
          const contexts = await chrome.runtime.getContexts({});
          return contexts.find((item) => item.contextType === 'SIDE_PANEL')?.documentUrl ?? null;
        }),
      { timeout: 15_000 },
    )
    .toContain(`#${route}`);
}

describe('Trading in Zerion', () => {
  extensionTest(
    'is offered with the open position and opens that market',
    async ({ context, page }) => {
      await mockHyperliquid(context, {
        referredBy: OTHER_REFERRER,
        positions: [BTC_LONG],
        promptsEnabled,
      });
      const card = await openConnectedSite(context, page);
      await expect(card.getByText('Trade in Zerion')).toBeVisible({ timeout: 30_000 });
      await expect(card.getByText('Long · 5x')).toBeVisible();
      await expect(card.getByText('+6.72% ($182.43)')).toBeVisible();

      await card.getByRole('button', { name: 'Open in Zerion' }).click();
      await expect(card).toHaveCount(0);
      await expectSidePanelAt(context, '/perps/BTC');
    },
  );

  extensionTest(
    'leaves the amounts out with Hide Balances on',
    async ({ context, page, extensionPopupUrl }) => {
      await mockHyperliquid(context, {
        referredBy: OTHER_REFERRER,
        positions: [BTC_LONG],
        promptsEnabled,
      });
      await page.goto(`${extensionPopupUrl}#/overview`);
      await expect(page.getByTestId('hyperliquid-account-card')).toBeVisible({ timeout: 30_000 });
      await page.keyboard.press('Shift+H');

      const card = await openConnectedSite(context, page);
      await expect(card.getByText('Long · 5x')).toBeVisible({ timeout: 30_000 });
      await expect(card.getByText('+6.72%', { exact: true })).toBeVisible();
      await expect(card.getByText('$')).toHaveCount(0);
    },
  );

  extensionTest('follows the referral code on the same card', async ({ context, page }) => {
    await mockHyperliquid(context, { promptsEnabled });
    const card = await openConnectedSite(context, page);
    await expect(card.getByText('Pay 4% less on Hyperliquid fees')).toBeVisible({
      timeout: 30_000,
    });
    const signing = await captureApprovalWindow(context, () =>
      card.getByRole('button', { name: 'Add code' }).click(),
    );
    await signing.approveSignature();
    await expect(card.getByText('Code added')).toBeVisible({ timeout: 30_000 });

    await card.getByRole('button', { name: 'Open in Zerion' }).click();
    await expectSidePanelAt(context, '/overview/perps');
  });

  extensionTest(
    'skips the explainer for a wallet that already trades on Hyperliquid',
    async ({ context, page, extensionPopupUrl }) => {
      await mockHyperliquid(context, { referredBy: OTHER_REFERRER, volume: '1000.0' });
      await page.goto(`${extensionPopupUrl}#/overview/perps`);
      await expect(page.getByText('By Volume')).toBeVisible({ timeout: 30_000 });
      await page.waitForTimeout(2000);
      await expect(page.getByRole('button', { name: 'Dismiss onboarding' })).toHaveCount(0);
    },
  );
});
