export interface HyperliquidPromptParams {
  /** `null` when the wallet fits neither prompt */
  prompt: 'referral' | 'trade' | null;
  /** The card on app.hyperliquid.xyz, or the row in our Perps tab */
  surface: 'site_card' | 'perps_tab';
  action: 'shown' | 'clicked' | 'applied' | 'failed' | 'dismissed' | 'not_shown';
  /** Set for `not_shown`: why nothing was offered */
  reason?: string;
  /** Set for `failed`; addresses are redacted before sending */
  error_message?: string;
}
