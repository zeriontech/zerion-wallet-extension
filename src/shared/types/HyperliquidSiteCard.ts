import { isObj } from '../isObj';

export interface HyperliquidSiteCardPosition {
  /** Full Hyperliquid market id, e.g. `BTC` or `xyz:NVDA` */
  coin: string;
  name: string;
  iconUrl: string;
  side: 'long' | 'short';
  leverage: number;
  /** Amounts arrive formatted: the content script only places them. `null` with Hide Balances on */
  margin: string | null;
  pnl: string;
  isPositivePnl: boolean;
}

export type HyperliquidSiteCard =
  | { state: 'referral'; error: string | null }
  | { state: 'codeAdded' }
  | { state: 'trade'; position: HyperliquidSiteCardPosition | null };

/**
 * What the card on app.hyperliquid.xyz asks the background to do. The answers
 * come back as an `InDappNotification`, not as message responses: open
 * extension pages answer every runtime message with `undefined`, and the first
 * response wins.
 */
export type HyperliquidSiteCardRequest =
  /** The page is ready: show a card if the connected wallet should see one */
  | { method: 'check' }
  | { method: 'addCode'; address: string }
  /** Opens that market, or the Perps tab when there is no position to name */
  | { method: 'openInZerion'; coin: string | null; source: 'trade_card' | 'referral_added' }
  | { method: 'dismiss'; address: string; prompt: 'referral' | 'trade' };

export interface HyperliquidSiteCardMessage {
  hyperliquidSiteCard: HyperliquidSiteCardRequest;
}

export function isHyperliquidSiteCardMessage(x: unknown): x is HyperliquidSiteCardMessage {
  return isObj(x) && isObj(x.hyperliquidSiteCard) && 'method' in x.hyperliquidSiteCard;
}
