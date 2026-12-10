import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import { isIntentQuote, toMultichainTransaction, type Quote2 } from 'src/shared/types/Quote';
import type { CustomConfiguration } from 'src/shared/types/TransactionConfiguration';
import { applyTransactionConfiguration } from '../applyTransactionConfiguration';

export function buildSimulationTransactions(quote: Quote2 | null, configuration: CustomConfiguration, gasPrices: ChainGasPrice | null): MultichainTransaction[] {
  if (!quote) return [];
  const configured = applyTransactionConfiguration(quote, configuration, gasPrices);
  return [configured.transactionApprove, isIntentQuote(configured) ? null : configured.transactionSwap]
    .filter((item): item is NonNullable<typeof item> => item != null)
    .map(toMultichainTransaction);
}
