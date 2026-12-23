import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import type { ExchangeSetReferrerAction } from '../actions/types';
import { buildSetReferrerAction } from '../actions/buildSetReferrerAction';
import { signAndSubmit, type SignAndSubmitDeps } from '../useCases/signAndSubmit';
import type { ExchangeResponse } from '../api/submitExchangeAction.types';
import { normalizeReferralCode } from '../prompts/pickPrompt';

export async function applyHyperliquidReferralCode({
  code,
  signTypedData,
  submit,
  now = Date.now,
}: {
  code: string;
  /** Gets the action too, because the typed data carries only its hash */
  signTypedData: (typedData: TypedData, action: ExchangeSetReferrerAction) => Promise<string>;
  now?: () => number;
} & Pick<SignAndSubmitDeps, 'submit'>): Promise<ExchangeResponse> {
  const normalizedCode = normalizeReferralCode(code);
  if (!normalizedCode) {
    throw new Error('A valid Hyperliquid referral code is required');
  }
  const action = buildSetReferrerAction({ code: normalizedCode });
  return signAndSubmit(
    { action, nonce: now() },
    { signTypedData: (typedData) => signTypedData(typedData, action), submit },
  );
}
