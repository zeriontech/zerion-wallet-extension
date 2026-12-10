import React from 'react';
import type { PerpAssetEntry } from 'src/modules/hyperliquid/findPerpAsset';
import type { TradeFormState, TradeSide } from './useTradeFormState';
import { CenteredAmountInput } from './CenteredAmountInput';

export function OpenPositionForm({
  asset,
  markPrice,
  availableToTrade,
  formState,
  onChange,
  onOpenLeverage,
  onOpenAutoClose,
  totalFeeRate,
  onFeeBreakdownClick,
}: {
  asset: PerpAssetEntry;
  markPrice: number;
  availableToTrade: number;
  formState: TradeFormState;
  onChange(patch: Partial<TradeFormState>): void;
  onOpenLeverage(): void;
  onOpenAutoClose(): void;
  totalFeeRate: number;
  onFeeBreakdownClick?(): void;
}) {
  const side: TradeSide = formState.side ?? 'long';
  const leverage = formState.leverage ?? 1;
  const amount = Number(formState.inputAmount) || 0;
  return (
    <section>
      <div role="group" aria-label="Side">
        <button
          type="button"
          aria-pressed={side === 'long'}
          onClick={() => onChange({ side: 'long' })}
        >
          Long
        </button>
        <button
          type="button"
          aria-pressed={side === 'short'}
          onClick={() => onChange({ side: 'short' })}
        >
          Short
        </button>
      </div>
      <CenteredAmountInput
        value={formState.inputAmount}
        onChange={(inputAmount) => onChange({ inputAmount })}
      />
      <button type="button" onClick={onOpenLeverage}>
        Leverage {leverage}×
      </button>
      <button type="button" onClick={onOpenAutoClose}>
        Take profit / Stop loss
      </button>
      <dl>
        <dt>Position size</dt>
        <dd>{amount * leverage} USD</dd>
        <dt>Available</dt>
        <dd>{availableToTrade}</dd>
        <dt>Mark price</dt>
        <dd>{markPrice}</dd>
        <dt>
          Fee{' '}
          <button type="button" onClick={onFeeBreakdownClick}>
            details
          </button>
        </dt>
        <dd>{totalFeeRate * 100}%</dd>
        <dt>Asset</dt>
        <dd>{asset.universe.name}</dd>
      </dl>
    </section>
  );
}
