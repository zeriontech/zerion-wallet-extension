import React from 'react';

export function CenteredAmountInput({
  value,
  placeholder = '0',
  autoFocus = true,
  onChange,
}: {
  value: string;
  placeholder?: string;
  autoFocus?: boolean;
  onChange(next: string): void;
}) {
  return (
    <label
      style={{ display: 'flex', justifyContent: 'center', fontSize: value.length > 8 ? 32 : 48 }}
    >
      <span>$</span>
      <input
        aria-label="Amount"
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.currentTarget.value)}
        style={{ width: `${Math.max(value.length, 1)}ch` }}
      />
    </label>
  );
}
