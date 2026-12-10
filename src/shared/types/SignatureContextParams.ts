import type { NetworkFeeSpeed } from './TransactionConfiguration';
import type { Quote2 } from './Quote';
import type { SwapFormState } from './SwapFormState';
import type { TrackedSwapAsset } from './QuoteErrorContext';
export type OrderReport = { quoteId: string; role: 'approve' | 'swap' | 'step' };
export type TransactionContextParams = {
  chain: string; feeValueCommon: string | null; feeSpeed?: NetworkFeeSpeed | null; feeGasPriceWei?: number | null; networkFeeUsd?: number | null;
  feeBlock?: number | null; feeSource?: string | null; feeFormulaVersion?: string | null; initiator: string; clientScope: string | null;
  addressAction: unknown | null; warningWasShown?: boolean; outputAmountColor?: 'grey' | 'red'; actionType?: string;
  method?: 'signTransaction' | 'signAndSendTransaction' | 'signAllTransactions'; orderReport?: OrderReport; quote?: Quote2; outputChain?: string | null;
};
export interface MessageContextParams { initiator: string; clientScope: string | null }
export type TransactionFormedContext = { scope: 'Swap' | 'Bridge'; formState: SwapFormState; slippagePercent?: number; quote: Quote2; inputAsset?: TrackedSwapAsset; outputAsset?: TrackedSwapAsset; inputTokenAmount: string | null; enoughBalance: boolean; warningWasShown: boolean; outputAmountColor: 'red' | 'grey' };
