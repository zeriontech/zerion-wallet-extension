import { useCallback, useLayoutEffect, useRef } from 'react';
type AnyFunction = (...args: never[]) => unknown;
export function useEvent<T extends AnyFunction>(callback: T) {
  const ref = useRef(callback);
  useLayoutEffect(() => { ref.current = callback; });
  return useCallback(((...args) => ref.current(...args)) as T, []);
}
