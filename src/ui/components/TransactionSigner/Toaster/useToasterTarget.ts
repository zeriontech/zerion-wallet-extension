import { useMemo } from 'react';
import { getExplorerUrl } from 'src/modules/ethereum/transactions/addressAction';
import { useStore } from 'src/shared/store/useStore';
import { localTransactionsStore } from 'src/ui/transactions/transactions-store';
import type { ActiveStepView } from './useToasterSession';
export interface ToasterTarget { hash: string | null; explorerUrl: string | null }
const EMPTY: ToasterTarget = { hash: null, explorerUrl: null };
export function useToasterTarget(step: ActiveStepView | null): ToasterTarget {
  const transactions = useStore(localTransactionsStore);
  return useMemo(() => {
    if (!step?.hash) return EMPTY;
    const local = transactions.find((tx) => tx.hash === step.hash || tx.signature === step.hash);
    return {
      hash: step.hash,
      explorerUrl:
        step.explorerUrl ??
        getExplorerUrl(step.toaster?.explorerUrlTemplate ?? null, step.hash) ??
        local?.addressAction?.transaction?.explorerUrl ??
        null,
    };
  }, [step, transactions]);
}
