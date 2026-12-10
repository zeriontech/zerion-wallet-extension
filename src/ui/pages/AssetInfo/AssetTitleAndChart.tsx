import React from 'react';
import type { Asset } from 'src/modules/zerion-api/requests/asset-get-fungible-full-info';
import { formatPriceValue } from 'src/shared/units/formatPriceValue';
import { formatPercent } from 'src/shared/units/formatPercent';
import { getColor, getSign } from './helpers';

export function AssetTitleAndChart({ asset, address }: { asset: Asset; address: string }) {
  const change = asset.meta.relativeChange1d;
  return (
    <section data-address={address}>
      <h1>
        {asset.meta.price == null
          ? 'Price Not Tracked'
          : formatPriceValue(asset.meta.price, 'en', 'USD')}
      </h1>
      {change == null ? null : (
        <p style={{ color: getColor(change) }}>
          {getSign(change)}
          {formatPercent(Math.abs(change), 'en')}%
        </p>
      )}
    </section>
  );
}
