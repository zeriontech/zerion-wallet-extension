import React from 'react';
import type { Asset } from 'src/modules/zerion-api/requests/asset-get-fungible-full-info';
import type { AssetChartPoint } from './types';
import { PULSE_CAP_CIRCLE_ID } from './plugins';
import './interaction';

export function AssetChart({
  asset,
  chartPoints,
  onRangeSelect,
}: {
  asset: Asset;
  chartPoints: AssetChartPoint[];
  onRangeSelect: (range: { startRangeIndex: number | null; endRangeIndex: number | null }) => void;
}) {
  const values = chartPoints.map((point) => point[1]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const path = chartPoints
    .map((point, index) => {
      const x = chartPoints.length > 1 ? (index / (chartPoints.length - 1)) * 100 : 50;
      return `${index ? 'L' : 'M'}${x},${100 - ((point[1] - min) / span) * 100}`;
    })
    .join(' ');
  return (
    <div
      aria-label={`${asset.symbol} price chart`}
      onMouseLeave={() => onRangeSelect({ startRangeIndex: null, endRangeIndex: null })}
    >
      <svg viewBox="0 0 100 100" role="img">
        <path d={path} fill="none" stroke="currentColor" />
      </svg>
      <span id={PULSE_CAP_CIRCLE_ID} />
    </div>
  );
}
