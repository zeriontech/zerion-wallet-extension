import React from 'react';
import type { PerpAssetEntry } from 'src/modules/hyperliquid/findPerpAsset';

export function PerpScrolledHeader({
  coin,
  displayName,
  asset,
  className,
}: {
  coin: string;
  displayName: string;
  asset: PerpAssetEntry | null;
  className?: string;
}) {
  return (
    <div className={className} data-coin={coin}>
      <strong>{displayName}</strong>
      {asset ? <span> — {asset.ctx.markPx}</span> : null}
    </div>
  );
}
