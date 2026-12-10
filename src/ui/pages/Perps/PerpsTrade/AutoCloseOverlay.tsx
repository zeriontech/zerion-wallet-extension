import React, { useState } from 'react';

interface Values {
  takeProfitPrice: string;
  stopLossPrice: string;
}

export function AutoCloseOverlay({
  open,
  initial,
  entryPrice,
  side,
  leverage,
  onConfirm,
  onClose,
}: {
  open: boolean;
  initial: Values;
  entryPrice: number;
  side: 'long' | 'short';
  leverage: number;
  onConfirm(values: Values): void;
  onClose(): void;
}) {
  const [takeProfitPrice, setTakeProfit] = useState(initial.takeProfitPrice);
  const [stopLossPrice, setStopLoss] = useState(initial.stopLossPrice);
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-label="Take profit and stop loss"
      data-entry={entryPrice}
      data-side={side}
      data-leverage={leverage}
    >
      <label>
        Take profit
        <input
          inputMode="decimal"
          value={takeProfitPrice}
          onChange={(event) => setTakeProfit(event.currentTarget.value.replace(/[^\d.]/g, ''))}
        />
      </label>
      <label>
        Stop loss
        <input
          inputMode="decimal"
          value={stopLossPrice}
          onChange={(event) => setStopLoss(event.currentTarget.value.replace(/[^\d.]/g, ''))}
        />
      </label>
      <button type="button" onClick={onClose}>
        Cancel
      </button>
      <button
        type="button"
        onClick={() => {
          onConfirm({ takeProfitPrice, stopLossPrice });
          onClose();
        }}
      >
        Confirm
      </button>
    </div>
  );
}
