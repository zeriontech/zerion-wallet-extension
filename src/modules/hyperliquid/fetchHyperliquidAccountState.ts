import { perpClearinghouseState } from './api/requests/perp-clearinghouse-state.client';
import { perpDexs } from './api/requests/perp-dexs.client';
import { spotClearinghouseState } from './api/requests/spot-clearinghouse-state.client';
import { userAbstraction } from './api/requests/user-abstraction.client';
import { computeEffectiveAccountValueUSD } from './computeEffectiveValues';
import type { HyperliquidAccountState } from './prompts/pickPrompt';

/**
 * Reads the account value and open positions across every perp DEX. Returns
 * `null` when a failed request could make a funded account look empty.
 */
export async function fetchHyperliquidAccountState(
  address: string,
): Promise<HyperliquidAccountState | null> {
  const [dexes, spotState, abstractionMode] = await Promise.all([
    perpDexs(),
    spotClearinghouseState({ address }),
    userAbstraction({ address }),
  ]);
  if (!dexes || !spotState) return null;

  const perpStates = await Promise.all(
    // `null` stands for the main perp DEX
    dexes.map((dex) => perpClearinghouseState({ address, dexIdentifier: dex?.name })),
  );
  if (perpStates.some((state) => state == null)) return null;

  const accountValue = computeEffectiveAccountValueUSD({
    perpStates,
    spotBalances: spotState.balances,
    abstractionMode: abstractionMode ?? 'disabled',
  });
  if (abstractionMode == null && accountValue <= 0 && spotState.balances.length > 0) {
    // The money may sit in spot, where only a unified account can trade with it
    return null;
  }

  return {
    accountValue,
    positions: perpStates
      .flatMap((state) => state?.assetPositions ?? [])
      .map((entry) => entry.position)
      .sort((a, b) => Number(b.marginUsed) - Number(a.marginUsed)),
  };
}
