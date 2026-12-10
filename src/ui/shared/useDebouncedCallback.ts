import { useEffect, useRef } from 'react';
export function useDebouncedCallback<T, K>(callback: (...args: T[]) => K, delay: number) {
  const callbackRef = useRef(callback);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  callbackRef.current = callback;
  useEffect(() => () => clearTimeout(timer.current), []);
  return (...args: T[]) => { clearTimeout(timer.current); timer.current = setTimeout(() => callbackRef.current(...args), delay); };
}
