import { useCallback, useState } from 'react';

export function useToggledValues<T>(initialValues: Set<T> | (() => Set<T>)) {
  const [values, setValues] = useState(initialValues);
  const toggleValue = useCallback((value: T) => {
    setValues((current) => {
      const next = new Set(current);
      next.has(value) ? next.delete(value) : next.add(value);
      return next;
    });
  }, []);
  return [values, toggleValue] as const;
}
