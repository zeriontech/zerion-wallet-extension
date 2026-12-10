import React from 'react';
import { Link } from 'react-router-dom';
import type { Perp } from 'src/modules/zerion-api/requests/search-query';

export function PerpsMarketRow({ perp }: { perp: Perp }) {
  const change = perp.meta.relativeChange1d;
  return (
    <Link to={`/perps/${encodeURIComponent(perp.name)}`}>
      <span>{perp.symbol}</span> <span>{perp.meta.price ?? '—'}</span>{' '}
      <small>
        {change == null ? '' : `${change > 0 ? '+' : ''}${(change * 100).toFixed(2)}%`} ·{' '}
        {perp.meta.maxLeverage}×
      </small>
    </Link>
  );
}
