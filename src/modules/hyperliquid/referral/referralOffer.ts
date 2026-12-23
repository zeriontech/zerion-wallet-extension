import type { PerpReferral } from '../api/requests/perp-referral.types';

/** Hyperliquid's own limit for a referral code */
const MAX_REFERRAL_CODE_LENGTH = 20;

export type NoReferralOfferReason =
  | 'cannot_sign'
  | 'referral_unavailable'
  | 'already_referred'
  | 'no_known_funds'
  | 'no_referral_code';

export type ReferralOffer =
  | { code: string; reason: null }
  | { code: null; reason: NoReferralOfferReason };

export function normalizeReferralCode(code: string | null | undefined): string | null {
  if (typeof code !== 'string') return null;
  const trimmed = code.trim();
  if (!trimmed || trimmed.length > MAX_REFERRAL_CODE_LENGTH) return null;
  return trimmed;
}

/** Our code is for wallets that have funds on Hyperliquid and no referrer yet */
export function getReferralOffer({
  canSign,
  referralCode,
  referral,
  accountValue,
}: {
  /** False for watch-only and Ledger wallets: they can't sign perps in our app */
  canSign: boolean;
  referralCode: string | null | undefined;
  /** `null` means the request failed, not that there is no referrer */
  referral: PerpReferral | null | undefined;
  /** `null` while it is unknown */
  accountValue: number | null | undefined;
}): ReferralOffer {
  const no = (reason: NoReferralOfferReason): ReferralOffer => ({ code: null, reason });
  if (!canSign) return no('cannot_sign');
  if (referral == null) return no('referral_unavailable');
  if (referral.referredBy) return no('already_referred');
  if (accountValue == null || accountValue <= 0) return no('no_known_funds');
  const code = normalizeReferralCode(referralCode);
  return code ? { code, reason: null } : no('no_referral_code');
}
