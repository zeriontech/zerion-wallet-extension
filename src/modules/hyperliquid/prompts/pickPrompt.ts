import type { PerpReferral } from '../api/requests/perp-referral.types';
import type { PerpPosition } from '../api/requests/perp-clearinghouse-state.types';

/** Hyperliquid's own limit for a referral code */
const MAX_REFERRAL_CODE_LENGTH = 20;

export type HyperliquidPromptKind = 'referral' | 'trade';

export type NoPromptReason =
  | 'cannot_sign'
  | 'referral_unavailable'
  | 'account_unavailable'
  | 'no_referral_code';

export type PickedPrompt =
  | { kind: 'referral'; code: string }
  | { kind: 'trade'; position: PerpPosition | null }
  | { kind: null; reason: NoPromptReason };

export interface HyperliquidAccountState {
  accountValue: number;
  /** Open positions across every perp DEX, largest margin first */
  positions: PerpPosition[];
}

export function normalizeReferralCode(code: string | null | undefined): string | null {
  if (typeof code !== 'string') return null;
  const trimmed = code.trim();
  if (!trimmed || trimmed.length > MAX_REFERRAL_CODE_LENGTH) return null;
  return trimmed;
}

/**
 * Picks the one prompt that fits what the wallet's Hyperliquid account still
 * allows: our referral code where it has funds and no referrer, our trading
 * screens everywhere else. A wallet without funds goes to our screens too,
 * because its first order there sets the code anyway.
 *
 * `null` for `referral` or `account` means the request failed. That is never
 * read as "no referrer" or "no funds".
 */
export function pickPrompt({
  canSign,
  referralCode,
  referral,
  account,
}: {
  /** False for watch-only and Ledger wallets: they can't trade in our screens */
  canSign: boolean;
  referralCode: string | null | undefined;
  referral: PerpReferral | null | undefined;
  account: HyperliquidAccountState | null | undefined;
}): PickedPrompt {
  if (!canSign) {
    return { kind: null, reason: 'cannot_sign' };
  }
  if (referral == null) {
    return { kind: null, reason: 'referral_unavailable' };
  }
  if (account == null) {
    return { kind: null, reason: 'account_unavailable' };
  }
  if (referral.referredBy || account.accountValue <= 0) {
    return { kind: 'trade', position: account.positions[0] ?? null };
  }
  const code = normalizeReferralCode(referralCode);
  if (!code) {
    return { kind: null, reason: 'no_referral_code' };
  }
  return { kind: 'referral', code };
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
