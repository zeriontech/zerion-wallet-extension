import { useEffect, useState } from 'react';
import type { PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';
import { armReadyClock, watchReadyClock } from './readyClock';

export function useReadyClock(unsigned: PendingAction[]): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => watchReadyClock(unsigned, setNow), [unsigned]);
  useEffect(
    () => armReadyClock(unsigned, now, () => setNow(Date.now())),
    [unsigned, now],
  );
  return now;
}
