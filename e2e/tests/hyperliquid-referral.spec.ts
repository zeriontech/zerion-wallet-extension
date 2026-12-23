import { expect } from '@playwright/test';
import { mockHyperliquid, openConnectedSite, OTHER_REFERRER } from 'e2e/fixtures/hyperliquid';
import { captureApprovalWindow } from 'e2e/fixtures/pages/dapp/approval-window';
import { createExtensionTest } from './test';

const extensionTest = createExtensionTest();
const { describe } = extensionTest;

describe('Hyperliquid referral code', () => {
  extensionTest('is added from the card on the site', async ({ context, page }) => {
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

    await card.getByRole('button', { name: 'Done' }).click();
    await expect(card).toHaveCount(0);
  });

  extensionTest('is offered on the site once per session', async ({ context, page }) => {
    await mockHyperliquid(context);
    const card = await openConnectedSite(context, page);
    await card.getByRole('button', { name: 'Not now' }).click({ timeout: 30_000 });
    await expect(card).toHaveCount(0);
    await page.reload();
    await page.waitForTimeout(5000);
    await expect(card).toHaveCount(0);
  });

  extensionTest('is not offered to a wallet with a referrer', async ({ context, page }) => {
    await mockHyperliquid(context, { referredBy: OTHER_REFERRER });
    const card = await openConnectedSite(context, page);
    await page.waitForTimeout(5000);
    await expect(card).toHaveCount(0);
  });

  extensionTest('is not offered while the switch is off', async ({ context, page }) => {
    await mockHyperliquid(context, { promptsEnabled: {} });
    const card = await openConnectedSite(context, page);
    await page.waitForTimeout(5000);
    await expect(card).toHaveCount(0);
  });

  extensionTest('is added from the Perps tab', async ({ context, page, extensionPopupUrl }) => {
    const { exchangeRequests } = await mockHyperliquid(context);
    await page.goto(`${extensionPopupUrl}#/overview/perps`);
    await page.getByRole('button', { name: 'Dismiss onboarding' }).click({ timeout: 30_000 });
    await expect(page.getByText('Pay 4% less on fees')).toBeVisible({ timeout: 30_000 });

    await page.getByRole('button', { name: 'Add code' }).click();
    await expect(page.getByText('Code added')).toBeVisible();
    await expect(page.getByText('Pay 4% less on fees')).toHaveCount(0);
    expect(exchangeRequests).toHaveLength(1);
  });

  extensionTest(
    'is named on the first order only',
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
