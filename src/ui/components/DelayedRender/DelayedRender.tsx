import React, { useEffect, useState } from 'react';

export function useRenderDelay(delay: number) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);
  return ready;
}
export function DelayedRender({ children, delay = 500 }: React.PropsWithChildren<{ delay?: number }>) {
  return useRenderDelay(delay) ? <>{children}</> : null;
}
