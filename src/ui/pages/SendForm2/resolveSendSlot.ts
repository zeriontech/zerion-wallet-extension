import type { NetworkFeeType } from 'src/modules/zerion-api/types/NetworkFeeType';
import type { TransactionPrepareError } from 'src/modules/zerion-api/types/TransactionPrepareError';
import { getSendErrorCopy } from './TransactionWarning/resolveSendTransactionWarning';

export type SendSlotButton = 'top-up' | 'send-disabled' | null;
export interface SendSlot {
  details: boolean;
  banner: { title: string; description: string | null } | null;
  button: SendSlotButton;
}

export function resolveSendSlot(
  response: { error: TransactionPrepareError | null; networkFee: NetworkFeeType | null } | null,
  context: { assetSymbol: string | null; nativeAssetSymbol: string | null },
): SendSlot {
  if (!response) return { details: false, banner: null, button: null };
  return {
    details: response.networkFee !== null,
    banner: response.error ? getSendErrorCopy(response.error, context) : null,
    button: response.error
      ? response.error.hint === 1
        ? 'top-up'
        : 'send-disabled'
      : null,
  };
}
