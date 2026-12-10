import { useEffect, useState } from 'react';
export function useStaleTime(value: unknown, staleTime: number) {
  const [isStale, setIsStale] = useState(false);
  useEffect(() => { setIsStale(false); const timer = setTimeout(() => setIsStale(true), staleTime); return () => clearTimeout(timer); }, [value, staleTime]);
  return { isStale };
}
