import React from 'react';
import { Link } from 'react-router-dom';
import type { PerpPosition } from 'src/modules/hyperliquid/api/requests/perp-clearinghouse-state.types';

export function PerpsPositionCard({
  position,
  markPx,
}: {
  position: PerpPosition;
  markPx: number | null;
}) {
  const long = Number(position.szi) >= 0;
  return (
    <Link to={`/perps/${encodeURIComponent(position.coin)}`}>
      <strong>
        {position.coin} {long ? 'Long' : 'Short'} {position.leverage.value}×
      </strong>
      <dl>
        <dt>Mark price</dt>
        <dd>{markPx ?? '—'}</dd>
        <dt>Position value</dt>
        <dd>{position.positionValue}</dd>
        <dt>Unrealized PnL</dt>
        <dd>{position.unrealizedPnl}</dd>
      </dl>
    </Link>
  );
}
