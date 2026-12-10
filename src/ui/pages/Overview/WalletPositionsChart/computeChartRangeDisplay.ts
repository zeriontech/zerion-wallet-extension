import dayjs from 'src/shared/date';
import { formatCurrencyValue } from 'src/shared/units/formatCurrencyValue';
import type { ChartPoint } from 'src/ui/components/chart/types';
import { getColor, getSign } from 'src/ui/pages/AssetInfo/helpers';

export type WalletChartPoint = ChartPoint<null>;

export interface ChartRangeDisplayParams {
  points: WalletChartPoint[];
  startRangeIndex: number | null;
  endRangeIndex: number | null;
  currency: string;
  hideBalances: boolean;
}

export interface ChartRangeDisplay {
  balance: string | null;
  change: string | null;
  changeColor: string;
  date: string;
}

const percent = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

export function computeChartRangeDisplay({
  points,
  startRangeIndex,
  endRangeIndex,
  currency,
  hideBalances,
}: ChartRangeDisplayParams): ChartRangeDisplay {
  let start = startRangeIndex;
  let end = endRangeIndex;
  if (start != null && (end == null || start > end)) [start, end] = [end, start];

  const first = points[0];
  const from = start == null ? first : points[start];
  const to = end == null ? points.at(-1) : points[end];
  const fromValue = from?.[1];
  const value = to?.[1];
  const change = fromValue != null && fromValue !== 0 && value != null
    ? ((value - fromValue) / fromValue) * 100
    : 0;
  const absolute = fromValue != null && value != null ? value - fromValue : 0;
  const activeDate = end != null && to?.[0] ? dayjs(to[0]).format('MMM D, YYYY, HH:mm') : '';
  const rangeStart = activeDate && start != null && from?.[0] != null && from[0] !== first?.[0]
    ? `${dayjs(from[0]).format('MMM D, YYYY, HH:mm')} → `
    : '';
  const base = { changeColor: getColor(change), date: `${rangeStart}${activeDate}` };

  if (hideBalances || value == null) return { ...base, balance: null, change: null };
  return {
    ...base,
    balance: formatCurrencyValue(value, 'en', currency),
    change: `${getSign(change)}${percent.format(Math.abs(change))}% (${formatCurrencyValue(Math.abs(absolute), 'en', currency)})`,
  };
}
