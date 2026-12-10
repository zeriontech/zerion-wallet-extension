import { getBestKnownTransactionCount } from '../getTransactionCount';
export async function uiGetBestKnownTransactionCount(params: Parameters<typeof getBestKnownTransactionCount>[1]) { const module = await import('../../../../ui/transactions/transactions-store'); return getBestKnownTransactionCount(module.localTransactionsStore.getState(), params); }
