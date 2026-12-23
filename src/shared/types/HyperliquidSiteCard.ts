import { isObj } from '../isObj';

export type HyperliquidSiteCard =
  | { state: 'referral'; error: string | null }
  | { state: 'codeAdded' };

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
  | { method: 'dismiss'; address: string };

export interface HyperliquidSiteCardMessage {
  hyperliquidSiteCard: HyperliquidSiteCardRequest;
}

export function isHyperliquidSiteCardMessage(x: unknown): x is HyperliquidSiteCardMessage {
  return isObj(x) && isObj(x.hyperliquidSiteCard) && 'method' in x.hyperliquidSiteCard;
}
