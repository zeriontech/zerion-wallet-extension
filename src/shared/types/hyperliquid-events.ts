export interface HyperliquidReferralPromptParams {
  /** The card on app.hyperliquid.xyz, or the row in our Perps tab */
  surface: 'site_card' | 'perps_tab';
  action: 'shown' | 'clicked' | 'applied' | 'failed' | 'dismissed' | 'not_shown';
  /** Set for `not_shown`: why nothing was offered */
  reason?: string;
  /** Set for `failed`; addresses are redacted before sending */
  error_message?: string;
}

export type HyperliquidFundingPromptAction = 'shown' | 'clicked_deposit' | 'dismissed';

export interface HyperliquidFundingPromptParams {
  action: HyperliquidFundingPromptAction;
  selected_chain?: string | null;
  selected_symbol?: string | null;
  amount_usd?: number | null;
  fees_usd?: number | null;
}
