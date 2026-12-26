import { expect } from '@playwright/test';
import type { BrowserContext } from '@playwright/test';
import { test } from './test';

test.describe.configure({ mode: 'parallel' });

const SEPOLIA_CHAIN_ID = '0xaa36a7';

/**
 * The approval's insufficient-balance warning is computed locally from the
 * wallet's positions. Mock a zero Sepolia balance so the test does not depend
 * on ZPI tracking the test address on the testnet.
 */
async function mockZeroSepoliaBalance(context: BrowserContext) {
  await context.route('**/wallet/get-simple-positions/v1*', async (route) => {
    const data = [
      {
        id: 'eth-ethereum-sepolia',
        amount: { currency: 'usd', quantity: '0', value: 0, usdValue: 0 },
        fungible: {
          id: 'eth',
          name: 'Ether',
          symbol: 'ETH',
          implementations: { 'ethereum-sepolia': { address: null, decimals: 18 } },
          iconUrl: null,
          verified: true,
          new: false,
          meta: { price: 2000, circulatingSupply: null, totalSupply: null, marketCap: null },
        },
        chain: { id: 'ethereum-sepolia', name: 'Ethereum Sepolia', iconUrl: '' },
      },
    ];
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data, meta: null, errors: null }),
    });
  });
}

test.describe('Transactions', () => {
  test('eth_sendTransaction opens the approval and surfaces the missing testnet balance', async ({
    context,
    dapp,
    onboardingWallet,
  }) => {
    await mockZeroSepoliaBalance(context);
    await dapp.approveConnection(onboardingWallet.address);
    await dapp.selectNetwork(SEPOLIA_CHAIN_ID);

    const approvalPromise = dapp.waitForApprovalWindow();
    await dapp.clickSendEth();
    const approval = await approvalPromise;
    await approval.expectSendTransaction();
    await expect(approval.dialog).toContainText('Insufficient balance', {
      timeout: 30_000,
    });
    await approval.cancelTransaction();
    await expect.poll(() => approval.page.isClosed()).toBe(true);
  });

  test('rejecting eth_sendTransaction returns error code 4001 to the dapp', async ({
    dapp,
    onboardingWallet,
  }) => {
    await dapp.approveConnection(onboardingWallet.address);
    await dapp.selectNetwork(SEPOLIA_CHAIN_ID);

    const approvalPromise = dapp.waitForApprovalWindow();
    const responsePromise = dapp.request('eth_sendTransaction', [
      {
        from: onboardingWallet.address,
        to: '0x0000000000000000000000000000000000000001',
        value: '0x0',
      },
    ]);
    const approval = await approvalPromise;
    await approval.expectSendTransaction();
    await approval.cancelTransaction();

    const response = await responsePromise;
    expect(response.ok).toBe(false);
    if (response.ok) {
      return;
    }
    expect(response.error.code).toBe(4001);
  });

  test('call data sent as `input` is simulated and shown as the `data` that is signed', async ({
    context,
    dapp,
    onboardingWallet,
  }) => {
    const callData = `0xa9059cbb${'0'.repeat(60)}beef${'0'.repeat(63)}1`;
    const simulated: Array<Record<string, unknown>> = [];
    await context.route('**/wallet/simulate-transactions/v1*', async (route) => {
      simulated.push(route.request().postDataJSON().transactions[0].evm);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: { action: null, warnings: [] } }),
      });
    });
    await dapp.approveConnection(onboardingWallet.address);
    await dapp.selectNetwork(SEPOLIA_CHAIN_ID);

    const approvalPromise = dapp.waitForApprovalWindow();
    const responsePromise = dapp.request('eth_sendTransaction', [
      {
        from: onboardingWallet.address,
        to: '0x000000000000000000000000000000000000dEaD',
        value: '0x0',
        gas: '0x186a0',
        input: callData,
        somethingElse: '0x1234',
      },
    ]);
    const approval = await approvalPromise;
    await approval.expectSendTransaction();
    await expect.poll(() => simulated.length, { timeout: 30_000 }).toBeGreaterThan(0);
    for (const transaction of simulated) {
      expect(transaction.data).toBe(callData);
      expect(transaction).not.toHaveProperty('input');
      expect(transaction).not.toHaveProperty('somethingElse');
    }
    await approval.page.getByRole('button', { name: /^Details$/ }).click();
    await expect(approval.dialog).toContainText(callData);
    await approval.page
      .locator('dialog[open]')
      .getByRole('button', { name: 'Close' })
      .first()
      .click();
    await approval.cancelTransaction();
    expect((await responsePromise).ok).toBe(false);
  });

  test('eth_sendTransaction with different `data` and `input` is declined without an approval', async ({
    dapp,
    onboardingWallet,
  }) => {
    await dapp.approveConnection(onboardingWallet.address);
    await dapp.selectNetwork(SEPOLIA_CHAIN_ID);

    const response = await dapp.request('eth_sendTransaction', [
      {
        from: onboardingWallet.address,
        to: '0x000000000000000000000000000000000000dEaD',
        value: '0x0',
        data: '0x',
        input: `0xa9059cbb${'0'.repeat(60)}beef${'0'.repeat(63)}1`,
      },
    ]);
    expect(response.ok).toBe(false);
    if (response.ok) {
      return;
    }
    expect(response.error.code).toBe(-32602);
    await dapp.expectNoExtensionPages();
  });

  test('eth_sendTransaction to a name instead of an address is declined without an approval', async ({
    dapp,
    onboardingWallet,
  }) => {
    await dapp.approveConnection(onboardingWallet.address);
    await dapp.selectNetwork(SEPOLIA_CHAIN_ID);

    const response = await dapp.request('eth_sendTransaction', [
      { from: onboardingWallet.address, to: 'recipient.eth', value: '0x0' },
    ]);
    expect(response.ok).toBe(false);
    if (response.ok) {
      return;
    }
    expect(response.error.code).toBe(-32602);
    await dapp.expectNoExtensionPages();
  });
});
