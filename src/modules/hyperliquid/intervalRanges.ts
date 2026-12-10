import type { PerpCandleInterval } from './api/requests/perp-candle-snapshot.types';
const hour = 3600000,
  day = hour * 24,
  ranges: Record<PerpCandleInterval, number> = {
    '1m': hour * 3,
    '5m': hour * 12,
    '15m': day * 2,
    '1h': day * 7,
    '12h': day * 90,
    '1d': day * 180,
    '1w': day * 1095,
    '1M': day * 3650,
  };
export const PERP_INTERVALS: PerpCandleInterval[] = [
  '1m',
  '5m',
  '15m',
  '1h',
  '12h',
  '1d',
  '1w',
  '1M',
];
export const DEFAULT_PERP_INTERVAL: PerpCandleInterval = '1h';
export function getIntervalRange(interval: PerpCandleInterval) {
  const endTime = Date.now();
  return { startTime: endTime - ranges[interval], endTime };
}
export const intervalLabel = (interval: PerpCandleInterval) =>
  interval === '1d' ? '1D' : interval === '1w' ? '1W' : interval;
