import type { NetworkFeeSpeed } from 'src/shared/types/TransactionConfiguration';
import type { FormChangeHandler } from 'src/ui/shared/forms/FormChangeHandler';

export type SendFormState2 = {
  inputChain: string;
  inputFungibleId: string;
  inputAmount?: string;
  inputKind?: 'token' | 'currency';
  to?: string;
  data?: string;
  nftId?: string;
  nftAmount?: string;
  gasLimit?: string;
  networkFeeSpeed?: NetworkFeeSpeed;
  maxFee?: string;
  maxPriorityFee?: string;
  gasPrice?: string;
  nonce?: string;
};

export type HandleChangeFunction = FormChangeHandler<SendFormState2>;
