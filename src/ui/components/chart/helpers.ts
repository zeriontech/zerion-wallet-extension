import { Theme } from 'src/ui/features/appearance';
import type { ChartPoint } from './types';

export const toScatterData = <T>(points: ChartPoint<T>[]) =>
  points.map(([x, y, extra]) => ({ x, y, extra }));

export function getChartColor({
  theme,
  isPositive,
  isHighlighted,
}: {
  theme: Theme;
  isPositive: boolean;
  isHighlighted: boolean;
}) {
  const light = theme === Theme.light;
  return isPositive
    ? isHighlighted
      ? light
        ? '#99dbb4'
        : '#2d4435'
      : light
        ? '#1fc260'
        : '#31b566'
    : isHighlighted
      ? light
        ? '#ffd0c9'
        : '#8a393b'
      : light
        ? '#ff4a4a'
        : '#ff5c5c';
}

export function getSortedRangeIndexes({
  startRangeIndex,
  endRangeIndex,
}: {
  startRangeIndex: number | null;
  endRangeIndex: number | null;
}) {
  if (startRangeIndex === null) return { startRangeIndex, endRangeIndex };
  if (endRangeIndex === null || startRangeIndex > endRangeIndex)
    return { startRangeIndex: endRangeIndex, endRangeIndex: startRangeIndex };
  return { startRangeIndex, endRangeIndex };
}

export function getYLimits(points: ChartPoint[]) {
  const values = points.map(([, value]) => value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const distance = max - min;
  const padding = min && max / min < 1.005 ? distance * 5 : distance * 0.05;
  return { min: min - padding, max: max + padding };
}

export function getXLimits(points: ChartPoint[]) {
  const min = points.at(0)?.[0] || 0;
  const last = points.at(-1)?.[0] || 0;
  return { min, max: last + (last - min) * 0.05 };
}
