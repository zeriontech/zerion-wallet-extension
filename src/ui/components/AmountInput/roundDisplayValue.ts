import BigNumber from 'bignumber.js';

function parse(value: string | null) {
  if (value == null || value === '') return null;
  const number = new BigNumber(value);
  return number.isNaN() ? null : number;
}

export function roundTokenDisplayValue(value: string | null): string | null {
  const number = parse(value);
  if (!number) return value;
  if (number.isZero()) return '0';
  const magnitude = number.abs();
  if (magnitude.gte(1000)) return number.decimalPlaces(0, BigNumber.ROUND_DOWN).toFixed();
  return magnitude.gte(1)
    ? number.decimalPlaces(3, BigNumber.ROUND_HALF_UP).toFixed()
    : number.precision(3, BigNumber.ROUND_HALF_UP).toFixed();
}

export function roundCurrencyDisplayValue(value: string | null): string | null {
  const number = parse(value);
  if (!number) return value;
  if (number.isZero()) return '0.00';
  return number.abs().lt(0.01)
    ? number.precision(2, BigNumber.ROUND_HALF_UP).toFixed()
    : number.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toFixed();
}
