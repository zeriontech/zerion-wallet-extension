import { BrowserStorage, SessionStorage } from 'src/background/webapis/storage';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { ReferralPromptHistory } from './referralPromptHistory';

/**
 * These records are keyed by wallet address, so they must not move into
 * `globalPreferences`: any website can read those through the
 * `wallet_getGlobalPreferences` RPC method.
 */
const HISTORY_KEY = 'hyperliquidReferralPromptHistory';
const DISMISSED_ROWS_KEY = 'hyperliquidReferralRowDismissed';
/** Lives until the browser closes, and survives service worker restarts */
const SHOWN_THIS_SESSION_KEY = 'hyperliquidReferralPromptShownThisSession';

export async function readPromptHistory(): Promise<ReferralPromptHistory> {
  return (await BrowserStorage.get<ReferralPromptHistory>(HISTORY_KEY)) ?? {};
}

export async function updatePromptHistory(
  update: (history: ReferralPromptHistory) => ReferralPromptHistory,
) {
  await BrowserStorage.set(HISTORY_KEY, update(await readPromptHistory()));
}

export async function wasPromptShownThisSession(): Promise<boolean> {
  return (await SessionStorage.get<boolean>(SHOWN_THIS_SESSION_KEY)) === true;
}

export async function markPromptShownThisSession() {
  await SessionStorage.set(SHOWN_THIS_SESSION_KEY, true);
}

export async function isReferralRowDismissed(address: string): Promise<boolean> {
  const dismissed = await BrowserStorage.get<Record<string, boolean>>(DISMISSED_ROWS_KEY);
  return dismissed?.[normalizeAddress(address)] === true;
}

export async function dismissReferralRow(address: string) {
  const dismissed = await BrowserStorage.get<Record<string, boolean>>(DISMISSED_ROWS_KEY);
  await BrowserStorage.set(DISMISSED_ROWS_KEY, { ...dismissed, [normalizeAddress(address)]: true });
}
