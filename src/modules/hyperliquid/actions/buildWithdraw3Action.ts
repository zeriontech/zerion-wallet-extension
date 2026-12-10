import { HYPERLIQUID_CHAIN, HYPERLIQUID_SIGNATURE_CHAIN_ID_HEX } from '../constants';
import type { ExchangeWithdraw3Action } from './types';
export const buildWithdraw3Action = ({
  amount,
  destination,
  time,
}: {
  amount: string;
  destination: string;
  time: number;
}): ExchangeWithdraw3Action => ({
  type: 'withdraw3',
  hyperliquidChain: HYPERLIQUID_CHAIN,
  signatureChainId: HYPERLIQUID_SIGNATURE_CHAIN_ID_HEX,
  amount,
  time,
  destination,
});
