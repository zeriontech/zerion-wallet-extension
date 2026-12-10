import { useMutation } from '@tanstack/react-query';
import { useCurrency } from 'src/modules/currency/useCurrency';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import { interpretTxBasedOnEligibility } from './uiInterpretTransaction';
export type SimulationResult = unknown | null;
export function useSimulateTransactions({ address, onSettled }: { address: string; onSettled(result: SimulationResult, transactions: MultichainTransaction[]): void }) { const { currency } = useCurrency(); return useMutation({ mutationFn: (transactions: MultichainTransaction[]) => interpretTxBasedOnEligibility({ address, transactions, eligibilityQueryData: false, eligibilityQueryStatus: 'success', currency, origin: 'https://app.zerion.io' }), onSettled: (data, _error, transactions) => onSettled(data ?? null, transactions) }); }
