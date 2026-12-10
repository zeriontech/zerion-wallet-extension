import { useCallback } from 'react';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import {
  useSimulateTransactions,
  type SimulationResult,
} from 'src/ui/shared/requests/useSimulateTransactions';

export type ButtonState = 'idle' | 'simulating';

export function useSendSimulation({
  address,
  transaction,
  simulated,
  onSimulationCompleted,
  onSign,
}: {
  address: string;
  transaction: MultichainTransaction | null;
  simulated: boolean;
  onSimulationCompleted: (result: SimulationResult, transaction: MultichainTransaction) => void;
  onSign: () => void;
}) {
  const mutation = useSimulateTransactions({
    address,
    onSettled: (result, transactions) => onSimulationCompleted(result, transactions[0]),
  });
  const fire = useCallback(() => {
    if (simulated) onSign();
    else if (transaction) mutation.mutate([transaction]);
  }, [mutation, onSign, simulated, transaction]);
  return { state: mutation.isLoading ? 'simulating' as const : 'idle' as const, fire };
}
