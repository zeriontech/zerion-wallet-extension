export type DateUnit = 'millisecond' | 'second' | 'minute' | 'hour' | 'day' | 'week' | 'isoWeek' | 'month' | 'quarter' | 'year';
export type ManipulateType = DateUnit;
export type OpUnitType = DateUnit;
export type QUnitType = DateUnit;
const units: Partial<Record<DateUnit, number>> = { millisecond: 1, second: 1000, minute: 60000, hour: 3600000, week: 604800000, isoWeek: 604800000 };
const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const parse = (input?: string | number | Date | null) => {
  if (input == null) return new Date();
  if (input instanceof Date || typeof input === 'number') return new Date(input);
  const match = /^(\d{4})(?:-(\d{2})-(\d{2}))?$/.exec(input);
  return match ? new Date(+match[1], +(match[2] || 1) - 1, +(match[3] || 1)) : new Date(input);
};
function moveMonths(date: Date, count: number) {
  const copy = new Date(date), day = copy.getDate();
  copy.setDate(1); copy.setMonth(copy.getMonth() + count);
  copy.setDate(Math.min(day, new Date(copy.getFullYear(), copy.getMonth() + 1, 0).getDate()));
  return copy;
}
function shift(date: Date, count: number, unit: DateUnit) {
  if (unit === 'month' || unit === 'quarter' || unit === 'year') return moveMonths(date, count * (unit === 'month' ? 1 : unit === 'quarter' ? 3 : 12));
  const copy = new Date(date);
  if (unit === 'day') copy.setDate(copy.getDate() + count); else copy.setTime(copy.getTime() + count * (units[unit] || 1));
  return copy;
}
function boundary(date: Date, unit: DateUnit, end: boolean) {
  const copy = new Date(date);
  if (unit === 'year') { copy.setMonth(end ? 11 : 0, end ? 31 : 1); copy.setHours(end ? 23 : 0, end ? 59 : 0, end ? 59 : 0, end ? 999 : 0); }
  else if (unit === 'month') { copy.setDate(end ? new Date(copy.getFullYear(), copy.getMonth() + 1, 0).getDate() : 1); copy.setHours(end ? 23 : 0, end ? 59 : 0, end ? 59 : 0, end ? 999 : 0); }
  else if (unit === 'week' || unit === 'isoWeek') { const first = unit === 'isoWeek' ? (copy.getDay() + 6) % 7 : copy.getDay(); copy.setDate(copy.getDate() + (end ? 6 - first : -first)); copy.setHours(end ? 23 : 0, end ? 59 : 0, end ? 59 : 0, end ? 999 : 0); }
  else if (unit === 'day') copy.setHours(end ? 23 : 0, end ? 59 : 0, end ? 59 : 0, end ? 999 : 0);
  else if (unit === 'hour') copy.setMinutes(end ? 59 : 0, end ? 59 : 0, end ? 999 : 0);
  else if (unit === 'minute') copy.setSeconds(end ? 59 : 0, end ? 999 : 0);
  else if (unit === 'second') copy.setMilliseconds(end ? 999 : 0);
  return copy;
}
const pad = (n: number, size = 2) => String(n).padStart(size, '0');
class LocalDate {
  constructor(private value: Date) {}
  format(pattern = 'YYYY-MM-DDTHH:mm:ssZ') {
    if (Number.isNaN(+this.value)) return 'Invalid Date';
    const h = this.value.getHours(), offset = -this.value.getTimezoneOffset(), sign = offset < 0 ? '-' : '+';
    const tokens: Record<string,string> = { YYYY: String(this.value.getFullYear()), MMMM: monthNames[this.value.getMonth()], MMM: monthNames[this.value.getMonth()].slice(0,3), MM: pad(this.value.getMonth()+1), DD: pad(this.value.getDate()), D: String(this.value.getDate()), HH: pad(h), H: String(h), hh: pad(h%12||12), h: String(h%12||12), mm: pad(this.value.getMinutes()), m: String(this.value.getMinutes()), ss: pad(this.value.getSeconds()), s: String(this.value.getSeconds()), SSS: pad(this.value.getMilliseconds(),3), a: h < 12 ? 'am' : 'pm', Z: `${sign}${pad(Math.floor(Math.abs(offset)/60))}:${pad(Math.abs(offset)%60)}` };
    return pattern.replace(/\[([^\]]*)\]|YYYY|MMMM|MMM|SSS|MM|DD|HH|hh|mm|ss|D|H|h|m|s|a|Z/g, (token, literal) => literal ?? tokens[token]);
  }
  add(count: number, unit: ManipulateType) { return new LocalDate(shift(this.value, count, unit)); }
  startOf(unit: OpUnitType) { return new LocalDate(boundary(this.value, unit, false)); }
  endOf(unit: OpUnitType) { return new LocalDate(boundary(this.value, unit, true)); }
  diff(other: LocalDate, unit: QUnitType, float = false) { const divisor = unit === 'day' ? 86400000 : units[unit] || 1; const value = (+this.value - +other.value) / divisor; return float ? value : Math.trunc(value); }
  isBefore(other: LocalDate, unit?: OpUnitType) { return +(unit ? this.startOf(unit) : this) < +(unit ? other.startOf(unit) : other); }
  isAfter(other: LocalDate, unit?: OpUnitType) { return +(unit ? this.startOf(unit) : this) > +(unit ? other.startOf(unit) : other); }
  hour(): number;
  hour(value: number): LocalDate;
  hour(value?: number) { if (value == null) return this.value.getHours(); const copy = new Date(this.value); copy.setHours(value); return new LocalDate(copy); }
  fromNow(withoutSuffix = false) { return this.from(Date.now(), withoutSuffix); }
  from(now: number, withoutSuffix = false) { const seconds = (+this.value - now) / 1000, amount = Math.abs(seconds); let text = amount < 45 ? 'a few seconds' : amount < 90 ? 'a minute' : amount < 2700 ? `${Math.round(amount/60)} minutes` : amount < 5400 ? 'an hour' : amount < 79200 ? `${Math.round(amount/3600)} hours` : amount < 129600 ? 'a day' : `${Math.round(amount/86400)} days`; return withoutSuffix ? text : seconds > 0 ? `in ${text}` : `${text} ago`; }
  valueOf() { return +this.value; }
  isValid() { return !Number.isNaN(+this.value); }
}
export default function dayjs(value?: string | number | Date | null, _format?: string) { return new LocalDate(parse(value)); }
