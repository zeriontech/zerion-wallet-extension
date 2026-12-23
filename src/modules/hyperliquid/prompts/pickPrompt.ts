import type { PerpReferral } from '../api/requests/perp-referral.types';
import type { PerpPosition } from '../api/requests/perp-clearinghouse-state.types';
import type { HyperliquidAccountState } from '../fetchHyperliquidAccountState';
import { getReferralOffer, type NoReferralOfferReason } from '../referral/referralOffer';

export type HyperliquidPromptKind = 'referral' | 'trade';

export type PickedPrompt =
  | { kind: 'referral'; code: string }
  | { kind: 'trade'; position: PerpPosition | null }
  | { kind: null; reason: NoReferralOfferReason };

/**
 * Picks the one prompt that fits what the wallet's Hyperliquid account still
 * allows: our referral code where it has funds and no referrer, our trading
 * screens everywhere else. A wallet without funds goes to our screens too,
 * because its first order there sets the code anyway.
 */
export function pickPrompt({
  account,
  ...input
}: {
  canSign: boolean;
  referralCode: string | null | undefined;
  referral: PerpReferral | null | undefined;
  /** `null` means the request failed, not that the account is empty */
  account: Pick<HyperliquidAccountState, 'accountValue' | 'positions'> | null | undefined;
}): PickedPrompt {
  const offer = getReferralOffer({ ...input, accountValue: account?.accountValue });
  if (offer.code != null) {
    return { kind: 'referral', code: offer.code };
  }
  const isForOurScreens = offer.reason === 'already_referred' || offer.reason === 'no_known_funds';
  if (account && isForOurScreens) {
    return { kind: 'trade', position: account.positions[0] ?? null };
  }
  return { kind: null, reason: offer.reason };
}

/** Whether the wallet has ever traded on Hyperliquid, on the site or in Zerion */
export function hasTradedOnHyperliquid({
  referral,
  positionsCount,
}: {
  referral: PerpReferral | null | undefined;
  positionsCount: number;
}): boolean {
  return positionsCount > 0 || Number(referral?.cumVlm ?? 0) > 0;
}
