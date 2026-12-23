export interface HyperliquidReferralPromptParams {
  /** The card on app.hyperliquid.xyz, or the row in our Perps tab */
  surface: 'site_card' | 'perps_tab';
  action: 'shown' | 'clicked' | 'applied' | 'failed' | 'dismissed' | 'not_shown';
  /** Set for `not_shown`: why nothing was offered */
  reason?: string;
  /** Set for `failed`; addresses are redacted before sending */
  error_message?: string;
}
