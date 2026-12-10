import React from 'react';
import type { PerpAssetEntry } from 'src/modules/hyperliquid/findPerpAsset';

export function Heading({ asset }: { asset: PerpAssetEntry }) {
  const price = Number(asset.ctx.markPx);
  const previous = Number(asset.ctx.prevDayPx);
  const change = previous ? (price / previous - 1) * 100 : 0;
  return (
    <header>
      <h1>{asset.universe.name}</h1>
      <strong>{price}</strong>{' '}
      <span>
        {change >= 0 ? '+' : ''}
        {change.toFixed(2)}%
      </span>
    </header>
  );
}

export function HeadingSkeleton() {
  return <header aria-busy="true">—</header>;
}
