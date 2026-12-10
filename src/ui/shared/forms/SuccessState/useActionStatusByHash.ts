import { useMemo, useRef } from 'react';
import type { ActionStatus } from 'src/modules/zerion-api/requests/wallet-get-actions';
import { useStore } from 'src/shared/store/useStore';
import { localTransactionsStore } from 'src/ui/transactions/transactions-store';
import { getTransactionObjectStatus } from 'src/modules/ethereum/transactions/getTransactionObjectStatus';
export function useActionStatusByHash(hash: string | null) {
  const actions = useStore(localTransactionsStore);
  const status = useMemo(() => {
    const action = actions.find(
      (item) => item.transaction?.hash === hash || item.signature === hash,
    );
    return action ? getTransactionObjectStatus(action) : null;
  }, [actions, hash]);
  const last = useRef<ActionStatus | null>(null);
  if (!hash) return 'pending';
  if (status) last.current = status;
  return last.current || 'pending';
}
