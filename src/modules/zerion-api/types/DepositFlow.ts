import type { Amount } from './Amount';

export type DepositFlow = 'buy' | 'receive';
export type OnrampEcosystem = 'ethereum' | 'solana';
export interface OnrampAsset {
  asset: { id: string; name: string; symbol: string; iconUrl: string | null };
  chain: { id: string; name: string; iconUrl: string | null };
}
export interface OnrampCountry { id: string; name: string }
export interface DepositPaymentMethod { id: string; name: string; iconUrl: string }
export interface DepositQuote extends OnrampAsset {
  provider: { id: string; name: string; iconUrl: string };
  supportedPaymentMethods: DepositPaymentMethod[];
  amount: Amount;
  rate?: number;
  fee?: Amount | null;
}
