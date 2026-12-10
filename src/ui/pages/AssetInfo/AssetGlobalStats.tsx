import React from 'react';
import type { AssetFullInfo } from 'src/modules/zerion-api/requests/asset-get-fungible-full-info';
import { formatCurrencyValue } from 'src/shared/units/formatCurrencyValue';

export function AssetGlobalStats({ assetFullInfo }: { assetFullInfo: AssetFullInfo }) {
  const { meta } = assetFullInfo.fungible;
  const ageHours = Math.floor(
    (Date.now() - new Date(assetFullInfo.extra.createdAt).getTime()) / 3600000,
  );
  const stats = [
    ageHours < 24 ? ['AGE', `${ageHours}h`] : null,
    meta.marketCap == null
      ? null
      : ['MARKET CAP', formatCurrencyValue(meta.marketCap, 'en', 'USD')],
    assetFullInfo.extra.liquidity == null
      ? null
      : ['LIQUIDITY', formatCurrencyValue(assetFullInfo.extra.liquidity, 'en', 'USD')],
  ].filter((item): item is string[] => Boolean(item));
  return (
    <div>
      {stats.map(([label, value]) => (
        <span key={label}>
          <small>{label}</small> {value}
        </span>
      ))}
    </div>
  );
}
