import React from 'react';
import type { PerpFill } from 'src/modules/hyperliquid/api/requests/perp-user-fills.types';

export function ChartBlock({
  coin,
  fills,
  displayName,
}: {
  coin: string;
  fills: PerpFill[];
  displayName: string;
}) {
  return (
    <section
      aria-label={`${displayName} price chart`}
      data-coin={coin}
      data-trades={fills.length}
      style={{ minHeight: 176 }}
    />
  );
}

export function ChartBlockSkeleton() {
  return <div aria-busy="true" style={{ height: 176 }} />;
}
