import React from 'react';
import type { PerpAssetEntry } from 'src/modules/hyperliquid/findPerpAsset';

export function StatsBlock({ asset }: { asset: PerpAssetEntry }) {
  return (
    <dl>
      <dt>24h volume</dt>
      <dd>{asset.ctx.dayNtlVlm}</dd>
      <dt>Open interest</dt>
      <dd>{asset.ctx.openInterest}</dd>
      <dt>Funding</dt>
      <dd>{asset.ctx.funding}</dd>
    </dl>
  );
}

export function StatsBlockSkeleton() {
  return <div aria-busy="true">—</div>;
}
