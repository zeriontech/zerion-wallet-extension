import React from 'react';
import type { PerpPosition } from 'src/modules/hyperliquid/api/requests/perp-clearinghouse-state.types';
import type { PerpAssetEntry } from 'src/modules/hyperliquid/findPerpAsset';
import type { TradeFormState } from './useTradeFormState';
import { CenteredAmountInput } from './CenteredAmountInput';

export function ClosePositionForm({
  asset,
  position,
  markPrice,
  formState,
  onChange,
  totalFeeRate,
  onFeeBreakdownClick,
}: {
  asset: PerpAssetEntry;
  position: PerpPosition;
  markPrice: number;
  formState: TradeFormState;
  onChange(patch: Partial<TradeFormState>): void;
  totalFeeRate: number;
  onFeeBreakdownClick?(): void;
}) {
  const value = Math.abs(Number(position.positionValue));
  return (
    <section>
      <h2>
        Close {Number(position.szi) >= 0 ? 'Long' : 'Short'} {asset.universe.name}
      </h2>
      <CenteredAmountInput
        value={formState.inputAmount}
        onChange={(inputAmount) => onChange({ inputAmount })}
      />
      {[25, 50, 75, 100].map((percent) => (
        <button
          key={percent}
          type="button"
          onClick={() => onChange({ inputAmount: String((value * percent) / 100) })}
        >
          {percent}%
        </button>
      ))}
      <dl>
        <dt>Mark price</dt>
        <dd>{markPrice}</dd>
        <dt>
          Fee{' '}
          <button type="button" onClick={onFeeBreakdownClick}>
            details
          </button>
        </dt>
        <dd>{totalFeeRate * 100}%</dd>
      </dl>
    </section>
  );
}
