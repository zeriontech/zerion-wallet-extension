import React from 'react';
import type { TradeMode, TradeSide } from './useTradeFormState';

export function TradeNavTitle({
  coin,
  displayName,
  mode,
  side,
  positionIsLong,
  markPrice,
}: {
  coin: string;
  displayName: string;
  mode: TradeMode | null;
  side: TradeSide;
  positionIsLong: boolean | null;
  markPrice: number;
}) {
  const action =
    mode === 'add' ? 'Add to' : mode === 'close' ? 'Close' : side === 'long' ? 'Long' : 'Short';
  const direction =
    mode && mode !== 'open' && positionIsLong != null ? (positionIsLong ? 'Long' : 'Short') : '';
  return (
    <header data-coin={coin}>
      <strong>
        {action} {direction} {displayName}
      </strong>
      <small>Price {markPrice > 0 ? markPrice : '—'}</small>
    </header>
  );
}
