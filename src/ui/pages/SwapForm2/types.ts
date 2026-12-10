import type { NetworkFeeSpeed } from 'src/shared/types/TransactionConfiguration';
import type { FormChangeHandler } from 'src/ui/shared/forms/FormChangeHandler';

export type SwapFormState2 = {
  inputChain: string;
  inputFungibleId: string;
  inputAmount?: string;
  inputKind?: 'token' | 'currency';
  inputAmountIsMax?: 'true';
  outputChain: string;
  outputFungibleId?: string;
  to?: string;
  slippage?: 'auto' | string;
  nonce?: string;
  networkFeeSpeed?: NetworkFeeSpeed;
  maxPriorityFee?: string;
  maxFee?: string;
  gasPrice?: string;
  gasLimit?: string;
};

export type HandleChangeFunction = FormChangeHandler<SwapFormState2>;
