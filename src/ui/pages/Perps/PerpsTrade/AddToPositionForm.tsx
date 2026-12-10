import React from 'react';
import type { PerpPosition } from 'src/modules/hyperliquid/api/requests/perp-clearinghouse-state.types';
import type { PerpAssetEntry } from 'src/modules/hyperliquid/findPerpAsset';
import type { TradeFormState } from './useTradeFormState';
import { CenteredAmountInput } from './CenteredAmountInput';

export function AddToPositionForm({
  asset,
  position,
  markPrice,
  availableToTrade,
  formState,
  onChange,
  totalFeeRate,
  onFeeBreakdownClick,
}: {
  asset: PerpAssetEntry;
  position: PerpPosition;
  markPrice: number;
  availableToTrade: number;
  formState: TradeFormState;
  onChange(patch: Partial<TradeFormState>): void;
  totalFeeRate: number;
  onFeeBreakdownClick?(): void;
}) {
  return (
    <section>
      <h2>
        Add to {Number(position.szi) >= 0 ? 'Long' : 'Short'} {asset.universe.name}
      </h2>
      <CenteredAmountInput
        value={formState.inputAmount}
        onChange={(inputAmount) => onChange({ inputAmount })}
      />
      <button type="button" onClick={() => onChange({ inputAmount: String(availableToTrade) })}>
        Max
      </button>
      <dl>
        <dt>Mark price</dt>
        <dd>{markPrice}</dd>
        <dt>Leverage</dt>
        <dd>{position.leverage.value}×</dd>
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
