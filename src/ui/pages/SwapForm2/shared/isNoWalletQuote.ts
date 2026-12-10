import type { Quote2 } from 'src/shared/types/Quote';

export const ADD_WALLET_PATH = '/get-started';
export const isNoWalletQuote = (quote: Quote2 | null): boolean =>
  (quote?.error as { code?: number } | null)?.code === 3;
