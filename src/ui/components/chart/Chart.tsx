import React, { useMemo, useRef } from 'react';
import type { Theme } from 'src/ui/features/appearance';
import { formatPriceValue } from 'src/shared/units/formatPriceValue';
import type {
  ChartDatasetConfig,
  ChartInteraction,
  ChartPlugins,
  ChartPoint,
  ChartTooltipOptions,
} from './types';

export function Chart<T>({
  chartPoints,
  onRangeSelect,
  style,
  currency,
  showValueLabels = true,
}: {
  chartPoints: ChartPoint<T>[];
  onRangeSelect: (range: { startRangeIndex: number | null; endRangeIndex: number | null }) => void;
  style?: React.CSSProperties;
  datasetConfig?: ChartDatasetConfig;
  tooltip?: ChartTooltipOptions;
  plugins?: ChartPlugins;
  interaction?: ChartInteraction;
  theme: Theme;
  currency: string;
  showValueLabels?: boolean;
}) {
  const start = useRef<number | null>(null);
  const values = useMemo(() => chartPoints.map(([, value]) => value), [chartPoints]);
  const min = values.length ? Math.min(...values) : null;
  const max = values.length ? Math.max(...values) : null;
  const indexAt = (event: React.PointerEvent) =>
    Math.max(
      0,
      Math.min(
        chartPoints.length - 1,
        Math.round(
          (event.nativeEvent.offsetX / Math.max(1, event.currentTarget.clientWidth)) *
            (chartPoints.length - 1),
        ),
      ),
    );
  return (
    <div
      style={{ position: 'relative', height: 132, ...style }}
      onPointerDown={(event) => {
        start.current = indexAt(event);
      }}
      onPointerUp={(event) => {
        onRangeSelect({ startRangeIndex: start.current, endRangeIndex: indexAt(event) });
        start.current = null;
      }}
    >
      <canvas aria-label="Price chart" style={{ width: '100%', height: '100%' }} />
      {showValueLabels && max != null ? <span>{formatPriceValue(max, 'en', currency)}</span> : null}
      {showValueLabels && min != null ? (
        <span style={{ position: 'absolute', bottom: 0, right: 0 }}>
          {formatPriceValue(min, 'en', currency)}
        </span>
      ) : null}
    </div>
  );
}
