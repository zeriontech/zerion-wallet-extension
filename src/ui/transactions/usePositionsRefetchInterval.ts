import { useEffect, useState } from 'react';
import { useRemoteConfigValue } from 'src/modules/remote-config/useRemoteConfigValue';
import { Store } from 'src/shared/store/store';
import { useStore } from 'src/shared/store/useStore';
import { localTransactionsStore } from './transactions-store';

const latestTransactionTime = new Store(0);
const recentWindowMs = 120_000;
const defaultIntervalMs = 1_000;
let handled: number | null = null;

localTransactionsStore.on('change', (transactions) => {
  const latest = transactions.at(0)?.timestamp;
  if (latest != null && latest > latestTransactionTime.getState()) {
    latestTransactionTime.setState(latest);
  }
});

function useCurrentTime(enabled: boolean) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => setNow(Date.now()), defaultIntervalMs);
    return () => clearInterval(timer);
  }, [enabled]);
  return now;
}

export function usePositionsRefetchInterval(fallback: number | false) {
  const latest = useStore(latestTransactionTime);
  const interval = useRemoteConfigValue('swap_form_balance_pulling_params').data?.interval_ms
    ?? defaultIntervalMs;
  const now = useCurrentTime(Boolean(latest && latest !== handled));
  if (!latest) return fallback;
  if (now - latest < recentWindowMs) return interval;
  handled = latest;
  return fallback;
}
