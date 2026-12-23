import type { HyperliquidSiteCard } from './HyperliquidSiteCard';

export type InDappNotification =
  | {
      notificationEvent: 'chainChanged';
      networkName: string;
      networkIcon: string;
    }
  | {
      notificationEvent: 'switchChainError';
      chainId: string;
    }
  | {
      notificationEvent: 'hyperliquidCard';
      /** The wallet that the card is about */
      address: string;
      card: HyperliquidSiteCard;
    };
