import { INTERNAL_ORIGIN } from 'src/background/constants';
import { getError } from 'src/shared/errors/getError';
import { walletPort } from 'src/ui/shared/channels';
import * as activityStore from '../perpsActivityStore';
import { applyHyperliquidReferralCode } from '../referral/applyReferralCode';

/**
 * Adds our referral code from inside the extension. Like every other perps
 * setup step, it signs without a separate window and reports to the activity
 * toaster.
 */
export async function runSetReferrer({ code }: { code: string }) {
  activityStore.start({ kind: 'perps-referral', label: 'Setting referrer…' });
  try {
    await applyHyperliquidReferralCode({
      code,
      signTypedData: (typedData) =>
        walletPort.request('signTypedData_v4', {
          typedData,
          typedDataContext: { initiator: INTERNAL_ORIGIN, clientScope: 'Perps' },
        }),
    });
    activityStore.succeed({ text: 'Code added' });
  } catch (error) {
    activityStore.fail(getError(error));
    throw error;
  }
}
