import { expect } from '@playwright/test';
import { test } from './test';

test.describe.configure({ mode: 'parallel' });

test.describe('Signatures', () => {
  test('personal_sign approves a signature and a rejection reaches the dapp', async ({
    dapp,
    onboardingWallet,
  }) => {
    await dapp.approveConnection(onboardingWallet.address);

    const approvalPromise = dapp.waitForApprovalWindow();
    await dapp.clickPersonalSign();
    const approval = await approvalPromise;
    await approval.expectSignMessage('Example `personal_sign` message');
    await approval.approveSignature();
    await dapp.expectSignature(dapp.personalSignResult);

    const rejectionPromise = dapp.waitForApprovalWindow();
    await dapp.clickPersonalSign();
    const rejection = await rejectionPromise;
    await rejection.rejectSignature();
    await expect(dapp.personalSignButton).toContainText(
      'Error: Tx Signature: User denied transaction signature.',
    );
  });

  test('eth_signTypedData_v4 signs typed data and reports rejection', async ({
    dapp,
    onboardingWallet,
  }) => {
    await dapp.approveConnection(onboardingWallet.address);

    const approvalPromise = dapp.waitForApprovalWindow();
    await dapp.clickTypedDataV4();
    const approval = await approvalPromise;
    await approval.expectTypedData('Sign Message');
    await approval.approveSignature();
    await dapp.expectSignature(dapp.typedDataV4Result);

    const rejectionPromise = dapp.waitForApprovalWindow();
    await dapp.clickTypedDataV4();
    const rejection = await rejectionPromise;
    await rejection.rejectSignature();
    await expect(dapp.typedDataV4Result).toContainText(
      'Error: Tx Signature: User denied transaction signature.',
    );
  });

  test('SIWE and the PermitSingle fixture are signed as personal_sign and typed data', async ({
    dapp,
    onboardingWallet,
  }) => {
    await dapp.approveConnection(onboardingWallet.address);

    const siwePromise = dapp.waitForApprovalWindow();
    await dapp.clickSiwe();
    const siweApproval = await siwePromise;
    await siweApproval.expectSignMessage('wants you to sign in with your Ethereum account');
    await siweApproval.approveSignature();
    await dapp.expectSignature(dapp.siweResult);

    const permitPromise = dapp.waitForApprovalWindow();
    await dapp.clickPermitSingle();
    const permitApproval = await permitPromise;
    await permitApproval.expectTypedData('Permit');
    await permitApproval.approveSignature();
    await dapp.expectSignature(dapp.permitVariantResult);
  });

  test('the signing shortcut ignores a held key and needs a new key press', async ({
    context,
    dapp,
    onboardingWallet,
    extensionPopupUrl,
  }) => {
    await dapp.approveConnection(onboardingWallet.address);

    const settings = await context.newPage();
    await settings.goto(`${extensionPopupUrl}#/settings/experiments`);
    const toggle = settings
      .getByText('Keyboard Shortcut to Sign', { exact: true })
      .locator('xpath=../..')
      .locator('input[type=checkbox]');
    await toggle.evaluate((element) => (element as HTMLInputElement).click());
    await expect.poll(() => toggle.isChecked()).toBe(true);
    await settings.close();

    const hex = `0x${Buffer.from('Shortcut test message', 'utf8').toString('hex')}`;
    const approvalPromise = dapp.waitForApprovalWindow();
    let settled = false;
    const responsePromise = dapp
      .request<string>('personal_sign', [hex, onboardingWallet.address])
      .finally(() => {
        settled = true;
      });
    const approval = await approvalPromise;
    await approval.expectSignMessage('Shortcut test message');

    // What the OS sends while keys pressed before the window opened are still held
    const cdp = await context.newCDPSession(approval.page);
    const modifiers = process.platform === 'darwin' ? 4 : 2;
    for (let index = 0; index < 40; index++) {
      await cdp.send('Input.dispatchKeyEvent', {
        type: 'rawKeyDown',
        modifiers,
        key: 'Enter',
        code: 'Enter',
        windowsVirtualKeyCode: 13,
        autoRepeat: true,
      });
      await approval.page.waitForTimeout(30);
    }
    expect(settled).toBe(false);
    expect(approval.page.isClosed()).toBe(false);

    await approval.page.keyboard.press('ControlOrMeta+Enter');
    const response = await responsePromise;
    expect(response.ok).toBe(true);
  });
});
