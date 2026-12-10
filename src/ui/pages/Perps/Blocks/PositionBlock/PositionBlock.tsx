import React from 'react';
import type { PerpPosition } from 'src/modules/hyperliquid/api/requests/perp-clearinghouse-state.types';

export function PositionBlock({
  position,
  displayName,
}: {
  position: PerpPosition;
  displayName: string;
}) {
  const size = Number(position.szi);
  return (
    <section>
      <h2>Position</h2>
      <dl>
        <dt>Side</dt>
        <dd>
          {size >= 0 ? 'Long' : 'Short'} {displayName}
        </dd>
        <dt>Size</dt>
        <dd>{Math.abs(size)}</dd>
        <dt>Entry price</dt>
        <dd>{position.entryPx}</dd>
        <dt>Unrealized PnL</dt>
        <dd>{position.unrealizedPnl}</dd>
        <dt>Leverage</dt>
        <dd>{position.leverage.value}×</dd>
        <dt>Liquidation price</dt>
        <dd>{position.liquidationPx ?? '—'}</dd>
      </dl>
    </section>
  );
}

export function PositionBlockSkeleton() {
  return <section aria-busy="true">Position</section>;
}
