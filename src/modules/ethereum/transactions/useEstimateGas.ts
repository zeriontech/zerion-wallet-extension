import { useQuery } from '@tanstack/react-query';
import type { IncomingTransaction } from '../types/IncomingTransaction';
import { estimateGas } from './fetchAndAssignGasPrice';
export function useEstimateGas({ transaction, keepPreviousData = false }: { transaction: IncomingTransaction | null; keepPreviousData?: boolean }) { return useQuery({ suspense: false, queryKey: ['estimateGas', transaction], queryFn: () => transaction ? estimateGas(transaction, (globalThis as any).networks) : null, enabled: Boolean(transaction), keepPreviousData }); }
