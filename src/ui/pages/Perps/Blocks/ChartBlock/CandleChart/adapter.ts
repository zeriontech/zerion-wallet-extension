import { _adapters, type TimeUnit } from 'chart.js';

const formats: Record<TimeUnit | 'datetime', string> = {
  datetime: 'MMM D, YYYY, h:mm:ss a',
  millisecond: 'h:mm:ss.SSS a',
  second: 'h:mm:ss a',
  minute: 'h:mm a',
  hour: 'HH:mm',
  day: 'MMM D',
  week: 'MMM D',
  month: 'MMM YYYY',
  quarter: '[Q]Q - YYYY',
  year: 'YYYY',
};

const unitMs: Partial<Record<TimeUnit, number>> = {
  millisecond: 1,
  second: 1_000,
  minute: 60_000,
  hour: 3_600_000,
  day: 86_400_000,
  week: 604_800_000,
};

_adapters._date.override({
  formats: () => formats,
  parse: (value) => {
    if (value instanceof Date) return value.getTime();
    if (typeof value === 'number') return value;
    if (typeof value !== 'string') return null;
    const time = Date.parse(value);
    return Number.isNaN(time) ? null : time;
  },
  format: (time) => new Date(time).toLocaleString('en'),
  add: (time, amount, unit) => {
    const fixed = unitMs[unit];
    if (fixed) return time + amount * fixed;
    const date = new Date(time);
    if (unit === 'month' || unit === 'quarter')
      date.setMonth(date.getMonth() + amount * (unit === 'quarter' ? 3 : 1));
    else date.setFullYear(date.getFullYear() + amount);
    return date.getTime();
  },
  diff: (max, min, unit) => (max - min) / (unitMs[unit] ?? 86_400_000),
  startOf: (time, unit) => {
    const date = new Date(time);
    if (unit === 'year') date.setMonth(0);
    if (unit === 'year' || unit === 'quarter' || unit === 'month') date.setDate(1);
    if (unit === 'quarter') date.setMonth(Math.floor(date.getMonth() / 3) * 3);
    if (unit === 'week' || unit === 'isoWeek') date.setDate(date.getDate() - date.getDay());
    if (unit !== 'millisecond') date.setMilliseconds(0);
    if (!['millisecond', 'second'].includes(unit)) date.setSeconds(0);
    if (!['millisecond', 'second', 'minute'].includes(unit)) date.setMinutes(0);
    if (!['millisecond', 'second', 'minute', 'hour'].includes(unit)) date.setHours(0);
    return date.getTime();
  },
  endOf(time, unit) {
    return this.startOf(this.add(time, 1, unit), unit) - 1;
  },
});
