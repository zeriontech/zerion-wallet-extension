import React, { useEffect, useState } from 'react';

const presets = [1, 2, 5, 10, 25];
const clamp = (value: number, max: number) => Math.min(max, Math.max(1, value));

export function LeverageOverlay({
  open,
  initialLeverage,
  maxLeverage,
  onConfirm,
  onClose,
}: {
  open: boolean;
  initialLeverage: number;
  maxLeverage: number;
  onConfirm(value: number): void;
  onClose(): void;
}) {
  const [value, setValue] = useState(initialLeverage);
  useEffect(() => {
    if (open) setValue(clamp(initialLeverage, maxLeverage));
  }, [initialLeverage, maxLeverage, open]);
  if (!open) return null;
  const values = [...new Set([...presets.filter((item) => item <= maxLeverage), maxLeverage])];
  return (
    <div role="dialog" aria-label="Leverage">
      <strong>{value}×</strong>
      <input
        aria-label="Leverage"
        type="range"
        min={1}
        max={maxLeverage}
        value={value}
        onChange={(event) => setValue(+event.currentTarget.value)}
      />
      {values.map((item) => (
        <button key={item} type="button" onClick={() => setValue(item)}>
          {item}×
        </button>
      ))}
      <button type="button" onClick={onClose}>
        Cancel
      </button>
      <button
        type="button"
        onClick={() => {
          onConfirm(value);
          onClose();
        }}
      >
        Confirm
      </button>
    </div>
  );
}
