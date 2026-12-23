export interface HyperliquidReferralPromptParams {
  /** The card on app.hyperliquid.xyz, or the row in our Perps tab */
  surface: 'site_card' | 'perps_tab';
  action: 'shown' | 'clicked' | 'applied' | 'failed' | 'dismissed' | 'not_shown';
  /** Set for `not_shown`: why nothing was offered */
  reason?: string;
  /** Set for `failed`; addresses are redacted before sending */
  error_message?: string;
}

/** The card on app.hyperliquid.xyz that offers trading in Zerion */
export interface HyperliquidTradePromptParams {
  action: 'shown' | 'clicked' | 'dismissed' | 'not_shown';
  /** `referral_added` is the same offer on the card that confirms the code */
  source: 'trade_card' | 'referral_added';
  /** Set for `not_shown`: why nothing was offered */
  reason?: string;
}

export type HyperliquidFundingPromptAction = 'shown' | 'clicked_deposit' | 'dismissed';

export interface HyperliquidFundingPromptParams {
  action: HyperliquidFundingPromptAction;
  selected_chain?: string | null;
  selected_symbol?: string | null;
  amount_usd?: number | null;
  fees_usd?: number | null;
}

export type HyperliquidAccountCardAction = 'shown' | 'clicked_manage' | 'dismissed';

export interface HyperliquidAccountCardParams {
  action: HyperliquidAccountCardAction;
  equity_usd: number;
  unrealized_pnl_usd: number;
  positions_count: number;
  /** `active_tab` when app.hyperliquid.xyz is the active tab. */
  source: 'active_tab' | 'account';
}
