import type { MultichainTransaction } from './MultichainTransaction';
import type { StringBase64 } from './StringBase64';

export type TransactionEVM = { type: string; from: string; to: string; nonce: string; chainId: string; gas: string; gasPrice: string | null; maxFee: string | null; maxPriorityFee: string | null; value: string; data: string; customData: object | null };
export function toIncomingTransaction(tx: TransactionEVM) {
  const { type, nonce, gas, gasPrice, maxFee, maxPriorityFee, ...rest } = tx;
  const result: Record<string, unknown> = { type: parseInt(type), nonce: parseInt(nonce), ...rest };
  if (gas) result.gasLimit = gas;
  if (maxFee != null || maxPriorityFee != null) { result.maxFeePerGas = maxFee; result.maxPriorityFeePerGas = maxPriorityFee; }
  else if (gasPrice != null) result.gasPrice = gasPrice;
  return result;
}
export type TransactionMultichainBackend = { evm: TransactionEVM | null; solana: string | null };
export type TypedDataDocument = { types: Record<string, { name: string; type: string }[]>; primaryType: string; domain: Record<string, unknown>; message: Record<string, unknown> | string };
export type IntentMultichain = { evm: TypedDataDocument | null; solana: string | null };
export type ContractMetadata2 = { id: string; name: string; iconUrl: string; explorer: { name: string; txUrl: string } | null };
type Amount = { quantity?: string; usdValue?: number | null; [key: string]: unknown };
export interface Quote2 {
  contractMetadata: ContractMetadata2; inputAmount?: Amount; outputAmount: Amount; outputAmountAfterFees: Amount; minimumOutputAmount: Amount;
  error: unknown | null; protocolFee: { basePercentage: number; percentage: number; fungible: unknown | null; amount: Amount };
  bridgeFee: { fungible: unknown | null; amount: Amount } | null; rate: { value: number; symbol: string }[]; time?: number | null;
  networkFee: { free: boolean; gasUsed?: number | null; amount: Amount | null; fungible: unknown | null } | null;
  transactionApprove: TransactionMultichainBackend | null; transactionSwap: TransactionMultichainBackend | null; quoteId: string;
  intentSwap: IntentMultichain | null; intentApprove: IntentMultichain | null; autoSlippage: number | null; finalSlippage: number | null;
}
export function isIntentQuote<T extends Pick<Quote2, 'intentSwap' | 'quoteId'>>(quote: T): quote is T & { intentSwap: IntentMultichain } { return quote.intentSwap != null && quote.quoteId !== ''; }
export const isExecutableQuote = (quote: Pick<Quote2, 'error' | 'transactionSwap' | 'intentSwap' | 'quoteId'>) => !quote.error && (quote.transactionSwap != null || isIntentQuote(quote));
export function filterQuotesByIntentCapability<T extends Quote2>(quotes: T[] | null, allowIntents: boolean) { return !quotes || allowIntents ? quotes : quotes.filter((quote) => !isIntentQuote(quote)); }
export function toMultichainTransaction(tx: TransactionMultichainBackend): MultichainTransaction {
  if (tx.solana) return { solana: tx.solana as StringBase64 };
  if (tx.evm) return { evm: toIncomingTransaction(tx.evm) };
  throw new Error('Unexpected TransactionMultichain object');
}
