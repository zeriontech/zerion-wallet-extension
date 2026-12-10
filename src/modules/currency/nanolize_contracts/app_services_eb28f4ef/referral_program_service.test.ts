import { expect, test, vi } from 'vitest';
import { referralProgramService } from '../../../referral-program/ReferralProgramService.background';

vi.hoisted(() => {
  globalThis.chrome = {
    runtime: {
      id: 'test-extension',
      getURL: (path: string) => `chrome-extension://test-extension/${path}`,
    },
  } as typeof chrome;
});

test('requires initialization before operations that need a wallet', async () => {
  await expect(
    referralProgramService.signReferralMessage({
      address: '0x0000000000000000000000000000000000000000',
      referralCode: 'friend',
    }),
  ).rejects.toThrowError(/^Options aren't expected to become null$/);

  await expect(
    referralProgramService.applyReferralCodeToAllWallets({
      referralCode: 'friend',
      eligibleAddresses: [],
    }),
  ).rejects.toThrowError(/^Options aren't expected to become null$/);

  const getWallet = (): never => {
    throw new Error('the wallet is only requested when an operation needs it');
  };

  expect(referralProgramService.initialize({ getWallet })).toBeUndefined();
  expect(referralProgramService.initialize({ getWallet })).toBeUndefined();
});
