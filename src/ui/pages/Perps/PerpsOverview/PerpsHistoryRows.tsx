import React from 'react';
import type { PerpFill } from 'src/modules/hyperliquid/api/requests/perp-user-fills.types';

interface LedgerUpdate {
  time: number;
  delta?: { usdc?: string };
  type?: string;
  hash?: string;
}

export function PerpsHistoryTradeRow({
  fill,
  leverage,
}: {
  fill: PerpFill;
  leverage: number | null;
}) {
  const pnl = Number(fill.closedPnl) - Number(fill.fee);
  return (
    <div>
      <strong>
        {fill.dir}
        {fill.liquidation ? ' Liquidation' : ''}
      </strong>{' '}
      {fill.sz} {fill.coin} @ {fill.px} {leverage ? `${leverage}×` : ''}{' '}
      <span>{pnl ? pnl : Number(fill.sz) * Number(fill.px)}</span>
    </div>
  );
}

export function PerpsHistoryListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} aria-busy="true">
          —
        </div>
      ))}
    </>
  );
}
export function PerpsHistoryLedgerRow({ update }: { update: LedgerUpdate }) {
  return (
    <div>
      <strong>{update.type ?? 'Transfer'}</strong> {update.delta?.usdc ?? ''}
    </div>
  );
}
