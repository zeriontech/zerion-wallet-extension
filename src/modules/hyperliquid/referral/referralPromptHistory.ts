import { normalizeAddress } from 'src/shared/normalizeAddress';

export const REFERRAL_PROMPT_COOLDOWN_MS = 1000 * 60 * 60 * 24 * 7;
export const MAX_REFERRAL_PROMPT_DISMISSALS = 3;

interface PromptRecord {
  shownAt: number;
  dismissals: number;
}

/** Keyed by normalized wallet address */
export type ReferralPromptHistory = Record<string, PromptRecord | undefined>;

export type PromptSuppression = 'prompted_recently' | 'dismissed_too_often';

export function getPromptSuppression(
  history: ReferralPromptHistory,
  address: string,
  now: number,
): PromptSuppression | null {
  const record = history[normalizeAddress(address)];
  if (!record) return null;
  if (record.dismissals >= MAX_REFERRAL_PROMPT_DISMISSALS) return 'dismissed_too_often';
  // A timestamp in the future (the clock was changed) still counts as recent
  if (now - record.shownAt < REFERRAL_PROMPT_COOLDOWN_MS) return 'prompted_recently';
  return null;
}

export function recordPromptShown(
  history: ReferralPromptHistory,
  address: string,
  now: number,
): ReferralPromptHistory {
  const key = normalizeAddress(address);
  return { ...history, [key]: { shownAt: now, dismissals: history[key]?.dismissals ?? 0 } };
}

export function recordPromptDismissed(
  history: ReferralPromptHistory,
  address: string,
  now: number,
): ReferralPromptHistory {
  const key = normalizeAddress(address);
  const { shownAt, dismissals } = history[key] ?? { shownAt: now, dismissals: 0 };
  return { ...history, [key]: { shownAt, dismissals: dismissals + 1 } };
}
