import { transactionService } from '../../../../background/transactions/TransactionService';
import { getBestKnownTransactionCount } from '../getTransactionCount';
export async function backgroundGetBestKnownTransactionCount(params: Parameters<typeof getBestKnownTransactionCount>[1]) { return getBestKnownTransactionCount(await transactionService.getTransactionsStore().getSavedState(), params); }
