import React, { useEffect, useRef } from 'react';

export function ActionSearch({
  value,
  onFocus,
  onChange,
}: {
  value?: string;
  onFocus: React.FocusEventHandler<HTMLInputElement>;
  onChange(value: string): void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    if (ref.current) ref.current.value = value || '';
  }, [value]);
  return (
    <input
      ref={ref}
      type="search"
      placeholder="Search"
      defaultValue={value}
      onFocus={onFocus}
      onChange={(event) => {
        clearTimeout(timer.current);
        const next = event.currentTarget.value;
        timer.current = setTimeout(() => onChange(next), 300);
      }}
    />
  );
}
