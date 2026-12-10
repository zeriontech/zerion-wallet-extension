import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useDebouncedCallback } from 'src/ui/shared/useDebouncedCallback';
export interface InputHandle { setValue: (value: string | number) => void }
export const DebouncedInput = React.forwardRef<InputHandle, { onChange(value: string): void; delay?: number; value: string | number; render(props: { value: string | number; handleChange(value: string): void }): React.ReactElement }>(
  ({ onChange, delay = 500, value, render }, ref) => {
    const [inner, setInner] = useState(value);
    const pending = useRef(false);
    const emit = useDebouncedCallback((next: string) => { pending.current = false; onChange(next); }, delay);
    useImperativeHandle(ref, () => ({ setValue: setInner }));
    useEffect(() => { if (!pending.current) setInner(value); }, [value]);
    const handleChange = useCallback((next: string) => { pending.current = true; setInner(next); emit(next); }, [emit]);
    return render({ value: inner, handleChange });
  },
);
