import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { HyperliquidPromptKind } from './pickPrompt';

const DAY_MS = 1000 * 60 * 60 * 24;

const PROMPT_COOLDOWN_MS: Record<HyperliquidPromptKind, number> = {
  referral: 7 * DAY_MS,
  trade: 14 * DAY_MS,
};
const MAX_PROMPT_DISMISSALS = 3;

interface PromptRecord {
  shownAt: number;
  dismissals: number;
}

/** One prompt's records, keyed by normalized wallet address */
export type PromptHistory = Record<string, PromptRecord | undefined>;

export type PromptSuppression = 'prompted_recently' | 'dismissed_too_often';

export function getPromptSuppression(
  kind: HyperliquidPromptKind,
  history: PromptHistory,
  address: string,
  now: number,
): PromptSuppression | null {
  const record = history[normalizeAddress(address)];
  if (!record) return null;
  if (record.dismissals >= MAX_PROMPT_DISMISSALS) return 'dismissed_too_often';
  // A timestamp in the future (the clock was changed) still counts as recent
  if (now - record.shownAt < PROMPT_COOLDOWN_MS[kind]) return 'prompted_recently';
  return null;
}

export function recordPromptShown(
  history: PromptHistory,
  address: string,
  now: number,
): PromptHistory {
  const key = normalizeAddress(address);
  return { ...history, [key]: { shownAt: now, dismissals: history[key]?.dismissals ?? 0 } };
}

export function recordPromptDismissed(
  history: PromptHistory,
  address: string,
  now: number,
): PromptHistory {
  const key = normalizeAddress(address);
  const { shownAt, dismissals } = history[key] ?? { shownAt: now, dismissals: 0 };
  return { ...history, [key]: { shownAt, dismissals: dismissals + 1 } };
}
