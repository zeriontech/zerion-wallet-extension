import type { AnyAddressAction } from 'src/modules/ethereum/transactions/addressAction';
import type { NetworkFeeSpeed } from './TransactionConfiguration';
import type { SwapFormState } from './SwapFormState';
import type { Quote2 } from './Quote';
import type { TrackedSwapAsset } from './QuoteErrorContext';

type ClientScope = string | 'Swap' | 'Bridge' | 'Send' | 'Zerion DNA' | 'External Dapp';

/** Tells the background which `transactionSent` hash to report to execute-order */
export type OrderReport = {
  quoteId: string;
  role: 'approve' | 'swap' | 'step';
};

export type TransactionContextParams = {
  chain: string; // Cannot use type {Chain} because it's not serializable and this object is being sent between Ports
  feeValueCommon: string | null;
  /** Selected network-fee speed, for `signed_transaction` analytics. */
  feeSpeed?: NetworkFeeSpeed | null;
  /** Effective gas price of the selected speed, in wei. */
  feeGasPriceWei?: number | null;
  /** The network fee the user saw at the selected speed, in USD. */
  networkFeeUsd?: number | null;
  /** Gas-service provenance of the selected speed (WLT-2742). */
  feeBlock?: number | null;
  feeSource?: string | null;
  feeFormulaVersion?: string | null;
  initiator: string;
  /**
   * The wallet attached Zerion's own paymaster to this transaction. Set by the
   * extension UI only, never from site input.
   */
  sponsoredByZerion?: boolean;
  clientScope: ClientScope | null;
  addressAction: AnyAddressAction | null;
  warningWasShown?: boolean;
  outputAmountColor?: 'grey' | 'red';
  /**
   * Overrides the `action_type` reported in the "Signed Transaction" event.
   * By default `action_type` is derived from the addressAction's displayValue,
   * which makes a cross-chain swap report `Bridge`. The swap flow forces
   * `Trade` here so same-chain and cross-chain swaps share one Action Type and
   * the Swap/Bridge distinction is carried solely by `client_scope` (WLT-1293).
   */
  actionType?: string;
  /**
   * Currenly only applies to Solana dapp requests
   * This indicates the method that the dapp called originally
   * and dictates the strategy for the SendTransaction View flow.
   * `signTransaction`:
   *     we return the signed tx to the dapp, and the dapp submits it to the node itself
   * `signAndSendTransaction`:
   *     we sign and submit tx to the node and return the "signature" (hash) to the dapp
   * `signAllTransactions`:
   *     TODO
   */
  method?: 'signTransaction' | 'signAndSendTransaction' | 'signAllTransactions';
  orderReport?: OrderReport;
} & (
  | { quote?: undefined; outputChain?: undefined }
  | {
      quote: Quote2;
      outputChain: string | null; // NetworkId
    }
);

export interface MessageContextParams {
  initiator: string;
  clientScope: ClientScope | null;
}

export type TransactionFormedContext = {
  scope: 'Swap' | 'Bridge';
  formState: SwapFormState;
  slippagePercent?: number;
  quote: Quote2;
  inputAsset?: TrackedSwapAsset;
  outputAsset?: TrackedSwapAsset;
  inputTokenAmount: string | null;
  enoughBalance: boolean;
  warningWasShown: boolean;
  outputAmountColor: 'red' | 'grey';
};
