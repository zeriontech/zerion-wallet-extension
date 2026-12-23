import { BrowserStorage } from 'src/background/webapis/storage';
import { normalizeAddress } from 'src/shared/normalizeAddress';

/**
 * Keyed by wallet address, so it must not move into `globalPreferences`:
 * websites can read those.
 */
const PROMPTED_AT_KEY = 'hyperliquidFundingPromptedAt';

type PromptedAt = Record<string, number | undefined>;

/** When the funding sheet was last offered to this wallet, or `null` if never */
export async function readFundingPromptedAt(address: string): Promise<number | null> {
  const promptedAt = await BrowserStorage.get<PromptedAt>(PROMPTED_AT_KEY);
  return promptedAt?.[normalizeAddress(address)] ?? null;
}

export async function saveFundingPromptedAt(address: string, now: number) {
  const promptedAt = await BrowserStorage.get<PromptedAt>(PROMPTED_AT_KEY);
  await BrowserStorage.set(PROMPTED_AT_KEY, { ...promptedAt, [normalizeAddress(address)]: now });
}
