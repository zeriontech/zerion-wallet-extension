import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { HyperliquidPromptKind } from './pickPrompt';

const DAY_MS = 1000 * 60 * 60 * 24;

export const PROMPT_COOLDOWN_MS: Record<HyperliquidPromptKind, number> = {
  referral: 7 * DAY_MS,
  trade: 14 * DAY_MS,
};

export const MAX_PROMPT_DISMISSALS = 3;

export interface PromptRecord {
  shownAt: number;
  dismissals: number;
}

/** Keyed by normalized wallet address */
export type PromptHistory = Record<
  string,
  Partial<Record<HyperliquidPromptKind, PromptRecord>> | undefined
>;

export type PromptSuppression = 'prompted_recently' | 'dismissed_too_often';

interface PromptKey {
  address: string;
  kind: HyperliquidPromptKind;
}

function getRecord(history: PromptHistory, { address, kind }: PromptKey): PromptRecord | null {
  return history[normalizeAddress(address)]?.[kind] ?? null;
}

function withRecord(
  history: PromptHistory,
  { address, kind }: PromptKey,
  record: PromptRecord,
): PromptHistory {
  const key = normalizeAddress(address);
  return { ...history, [key]: { ...history[key], [kind]: record } };
}

export function getPromptSuppression(
  history: PromptHistory,
  key: PromptKey,
  now: number,
): PromptSuppression | null {
  const record = getRecord(history, key);
  if (!record) return null;
  if (record.dismissals >= MAX_PROMPT_DISMISSALS) return 'dismissed_too_often';
  // A timestamp in the future (the clock was changed) still counts as recent
  if (now - record.shownAt < PROMPT_COOLDOWN_MS[key.kind]) return 'prompted_recently';
  return null;
}

export function recordPromptShown(
  history: PromptHistory,
  key: PromptKey,
  now: number,
): PromptHistory {
  const dismissals = getRecord(history, key)?.dismissals ?? 0;
  return withRecord(history, key, { shownAt: now, dismissals });
}

export function recordPromptDismissed(
  history: PromptHistory,
  key: PromptKey,
  now: number,
): PromptHistory {
  const record = getRecord(history, key) ?? { shownAt: now, dismissals: 0 };
  return withRecord(history, key, { ...record, dismissals: record.dismissals + 1 });
}
