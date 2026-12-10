import React from 'react';
import type { Asset } from 'src/modules/zerion-api/requests/asset-get-fungible-full-info';
import { formatPriceValue } from 'src/shared/units/formatPriceValue';
import { emDash } from 'src/shared/typography';

export function AssetHeader({ asset, className }: { asset: Asset; className?: string }) {
  return (
    <div className={className}>
      <span>{asset.symbol}</span>
      {asset.meta.price == null ? null : (
        <span>
          {emDash} {formatPriceValue(asset.meta.price, 'en', 'USD')}
        </span>
      )}
    </div>
  );
}

export function AssetDefaultHeader({ asset, className }: { asset: Asset; className?: string }) {
  return (
    <div className={className}>
      <strong>{asset.name}</strong>
      <small>
        {asset.symbol}
        {asset.verified ? ' ✓' : ''}
      </small>
    </div>
  );
}
