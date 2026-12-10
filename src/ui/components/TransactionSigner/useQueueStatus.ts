import { useEffect, useState } from 'react';
import { getQueueStatus, subscribeChange } from './store';
import type { QueueStatus } from './types';
export function useQueueStatus(queueId: string | null): QueueStatus | null {
  const [status, setStatus] = useState(() => queueId ? getQueueStatus(queueId) : null);
  useEffect(() => {
    if (!queueId) {
      setStatus(null);
      return;
    }
    const refresh = () => setStatus(getQueueStatus(queueId));
    refresh();
    return subscribeChange(refresh);
  }, [queueId]);
  return status;
}
