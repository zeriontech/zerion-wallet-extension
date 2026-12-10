import type { NetworkFeeSpeed } from 'src/shared/types/TransactionConfiguration';

export type SendFormState = {
  type: 'token' | 'nft';
  nftAmount: string;
  addressInputValue?: string;
  to?: string;
  data?: string;
  tokenValue?: string;
  tokenChain?: string;
  tokenAssetCode?: string;
  nftId?: string;
  gasLimit?: string;
  networkFeeSpeed?: NetworkFeeSpeed;
  maxFee?: string;
  maxPriorityFee?: string;
  gasPrice?: string;
  nonce?: string;
  slippage?: never;
};
