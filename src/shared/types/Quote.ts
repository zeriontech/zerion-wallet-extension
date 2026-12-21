import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { Fungible } from 'src/modules/zerion-api/types/Fungible';
import type { Amount } from 'src/modules/zerion-api/types/Amount';
import type { TransactionPrepareError } from 'src/modules/zerion-api/types/TransactionPrepareError';
import type { PartiallyRequired } from '../type-utils/PartiallyRequired';
import type { MultichainTransaction } from './MultichainTransaction';
import type { StringBase64 } from './StringBase64';

export type TransactionEVM = {
  /**
   * Format: hex
   * @description Type of transaction
   * @example 0x1
   */
  type: string;
  from: string;
  to: string;
  /**
   * Format: hex
   * @description Transaction nonce // [!code link {"token":"Transaction","href":"/docs-v2/swap/entities.html#transaction"}]
   * @example 0x112
   */
  nonce: string;
  /**
   * Format: hex
   * @description ID of chain
   * @example 0x42
   */
  chainId: string;
  /**
   * Format: hex
   * @description Gas limit
   * @example 0x123456
   */
  gas: string;
  /**
   * Format: hex
   * @description Gas limit
   * @example 0x123456
   */
  gasPrice: string | null;
  /**
   * Format: hex
   * @description Maximum fee
   * @example 0x1000000
   */
  maxFee: string | null;
  /**
   * Format: hex
   * @description Maximum priority fee
   * @example 0x10
   */
  maxPriorityFee: string | null;
  /**
   * Format: hex
   * @description Transaction value // [!code link {"token":"Transaction","href":"/docs-v2/swap/entities.html#transaction"}]
   * @example 0x0
   */
  value: string;
  /**
   * Format: hex
   * @description Transaction data //
   * @example 0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890
   */
  data: string;
  /** @description Custom data for the transaction */
  customData: {
    paymasterParams: object | null;
    /**
     * Format: hex
     * @description Gas per pubdata byte limit
     * @example 0x123456
     */
    gasPerPubdataByte: string | null;
  } | null;
};
export function toIncomingTransaction(
  tx: TransactionEVM,
): PartiallyRequired<IncomingTransaction, 'from' | 'chainId'> {
  const { type, nonce, gas, gasPrice, maxFee, maxPriorityFee, ...rest } = tx;
  const partial: IncomingTransaction = {
    type: parseInt(type),
    nonce: parseInt(nonce),
  };
  if (gas) {
    partial.gasLimit = gas;
  }
  // For legacy (0), access-list (1) and EIP-1559 (2) transactions the fee
  // fields decide the type: ethers refuses max fees on type 0/1 and a gas
  // price on type 2. Other types (blob, EIP-7702, zkSync EIP-712) keep theirs.
  if (maxFee != null || maxPriorityFee != null) {
    partial.maxPriorityFeePerGas = maxPriorityFee;
    partial.maxFeePerGas = maxFee;
    if (partial.type === 0 || partial.type === 1) {
      partial.type = 2;
    }
  } else if (gasPrice != null) {
    partial.gasPrice = gasPrice;
    if (partial.type === 2) {
      partial.type = 0;
    }
  }
  return {
    ...partial,
    ...rest,
  };
}

type TransactionSolana = string;

export type TransactionMultichainBackend = {
  evm: null | TransactionEVM;
  solana: null | TransactionSolana;
};

type TransactionMultichain = TransactionMultichainBackend;

/**
 * EIP-712 document from the swap API: `types` may lack `EIP712Domain` and
 * `message` may arrive as a JSON string.
 */
export type TypedDataDocument = {
  types: Record<string, Array<{ name: string; type: string }>>;
  primaryType: string;
  domain: {
    name?: string;
    version?: string;
    chainId?: number | string;
    verifyingContract?: string;
    salt?: string;
  };
  message: Record<string, unknown> | string;
};

/** EIP-712 document on EVM; base64 transaction to sign without broadcasting on Solana */
export type IntentMultichain = {
  evm: null | TypedDataDocument;
  solana: null | TransactionSolana;
};

export type ContractMetadata2 = {
  /**
   * @description ID of liquidity source, may be used as `source_id` parameter
   * @example defi-sdk
   */
  id: string;
  /**
   * @description Human-readable name of liquidity source
   * @example Zerion
   */
  name: string;
  /**
   * @description URL with icon of liquidity source, might be empty
   * @example https://protocol-icons.s3.amazonaws.com/zerion%20defi%20sdk.png
   */
  iconUrl: string;
  /** @description Explorer details */
  explorer: {
    /**
     * @description Name of explorer to be shown to the user
     * @example DecentScan
     */
    name: string;
    /**
     * @description Template for link to tx, replace {HASH} with an actual tx hash
     * @example https://decentscan/xyz/tx={HASH}
     */
    txUrl: string;
  } | null;
};

// TODO: rename to Quote when QuoteLegacy is removed
export interface Quote2 {
  contractMetadata: ContractMetadata2;
  /** @description Input amount the quote was built for */
  inputAmount?: Amount;
  /** @description Expected output amount for the swap */
  outputAmount: Amount;
  /** @description Expected output amount for the swap after all fees are deducted */
  outputAmountAfterFees: Amount;
  /** @description Minimum expected output amount for the swap */
  minimumOutputAmount: Amount;
  /** @description Error information if the swap cannot proceed.
   *     If both transactionApprove and transactionSwap props are null, this object must be defined.
   *      */
  error: null | TransactionPrepareError;
  /** @description Protocol fee information */
  protocolFee: {
    /** @description Base percentage for the fee (5 means 5%) */
    basePercentage: number;
    /** @description Actual percentage applied for the fee */
    percentage: number;
    fungible: null | Fungible;
    amount: Amount;
  };
  /** @description Bridge fee information if applicable */
  bridgeFee: null | {
    fungible: null | Fungible;
    amount: Amount;
  };
  /** @description Exchange rate information as a tuple */
  rate: {
    value: number;
    symbol: string;
  }[];
  /** @description Estimated time if applicable (when it's a bridge transaction) */
  time?: null | number;
  /** @description Network fee information */
  networkFee: null | {
    /** @description Whether the network fee is free */
    free: boolean;
    /**
     * @description Expected gas units the fee is priced on (WLT-2743).
     * Summed across every transaction the fee covers.
     */
    gasUsed?: number | null;
    /** @description Fee amount (can be expected fee or max fee) */
    amount: Amount | null;
    fungible: null | Fungible;
  };
  /** @description Approval transaction if required */
  transactionApprove: null | TransactionMultichain;
  /** @description Main swap transaction */
  transactionSwap: null | TransactionMultichain;
  /** @description Opaque id for `transaction/execute-order/v1`. Empty on a quote carrying `error` */
  quoteId: string;
  /** @description Swap Intent to sign off-chain instead of sending `transactionSwap` */
  intentSwap: null | IntentMultichain;
  /** @description Permit to sign off-chain. Mutually exclusive with `transactionApprove` */
  intentApprove: null | IntentMultichain;
  /** @description Slippage chosen by the backend when the request omits one (auto mode). */
  autoSlippage: number | null;
  /**
   * @description Slippage applied to the quote, in percent (e.g. 0.5 = 0.5%).
   *   v3 always reports it, including in auto mode.
   */
  slippage?: number | null;
  /**
   * @description Final slippage applied to the quote, in percent.
   *   v2 name; v3 reports the same value as `slippage`.
   */
  finalSlippage: number | null;
}

/** The only test for executing a quote as an Intent Swap */
export function isIntentQuote<T extends Pick<Quote2, 'intentSwap' | 'quoteId'>>(
  quote: T,
): quote is T & { intentSwap: IntentMultichain } {
  return quote.intentSwap != null && quote.quoteId !== '';
}

/** No `error` and either a swap transaction or an intent with a non-empty `quoteId` */
export function isExecutableQuote(
  quote: Pick<Quote2, 'error' | 'transactionSwap' | 'intentSwap' | 'quoteId'>,
) {
  if (quote.error) {
    return false;
  }
  return quote.transactionSwap != null || isIntentQuote(quote);
}

export function filterQuotesByIntentCapability<T extends Quote2>(
  quotes: T[] | null,
  allowIntents: boolean,
): T[] | null {
  if (!quotes || allowIntents) {
    return quotes;
  }
  return quotes.filter((quote) => !isIntentQuote(quote));
}

export function toMultichainTransaction(tx: TransactionMultichain): MultichainTransaction {
  if (tx.solana) {
    return { solana: tx.solana as StringBase64 };
  } else if (tx.evm) {
    return { evm: toIncomingTransaction(tx.evm) };
  }
  throw new Error('Unexpected TransactionMultichain object');
}
