import { perpClearinghouseState } from './api/requests/perp-clearinghouse-state.client';
import type { PerpPosition } from './api/requests/perp-clearinghouse-state.types';
import { perpDexs } from './api/requests/perp-dexs.client';
import { spotClearinghouseState } from './api/requests/spot-clearinghouse-state.client';
import { userAbstraction } from './api/requests/user-abstraction.client';
import { computeEffectiveAccountValueUSD } from './computeEffectiveValues';

export interface HyperliquidAccountState {
  /** What the wallet can trade perps with, unified accounts included */
  accountValue: number;
  /** Whether it holds any token on the spot side, tradable as perps margin or not */
  hasSpotBalance: boolean;
  /** Open positions across every perp DEX, largest margin first */
  positions: PerpPosition[];
}

/**
 * Reads the account value and open positions across every perp DEX and spot.
 * Returns `null` when a failed request could make a funded account look empty.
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

  // `undefined` stands for the main perp DEX, which the list holds as `null`
  const dexIdentifiers = [undefined, ...dexes.flatMap((dex) => (dex ? [dex.name] : []))];
  const perpStates = await Promise.all(
    dexIdentifiers.map((dexIdentifier) => perpClearinghouseState({ address, dexIdentifier })),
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
    hasSpotBalance: spotState.balances.some((balance) => Number(balance.total) > 0),
    positions: perpStates
      .flatMap((state) => state?.assetPositions ?? [])
      .map((entry) => entry.position)
      .sort((a, b) => Number(b.marginUsed) - Number(a.marginUsed)),
  };
}
