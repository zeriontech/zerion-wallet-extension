import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useEvent } from '../useEvent';

export function useSearchParamsObj<T extends Record<string, string | undefined>>() {
  const [params, update] = useSearchParams();
  const current = useMemo(() => Object.fromEntries(params) as Partial<T>, [params]);
  const stableUpdate = useEvent(update);
  const setCurrent = useCallback((action: (value: Partial<T>) => Partial<T>) => {
    stableUpdate((previous) => {
      const before = Object.fromEntries(previous) as Partial<T>;
      const after = action(before);
      const next = new URLSearchParams();
      Object.entries(after).forEach(([key, value]) => { if (value) next.set(key, value); });
      return next;
    }, { replace: true });
  }, [stableUpdate]);
  return [current, setCurrent] as const;
}
