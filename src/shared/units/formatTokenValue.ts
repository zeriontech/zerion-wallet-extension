import BigNumber from 'bignumber.js';
import { NBSP } from '../typography';

export function roundTokenValue(value: BigNumber.Value) {
  const number = Number(value);
  return new Intl.NumberFormat('en', Math.abs(number) < 0.1
    ? { maximumSignificantDigits: 2 }
    : { useGrouping: false, maximumFractionDigits: 3 }).format(number);
}
export function formatTokenValue(value: BigNumber.Value, symbol?: string, { notation }: { notation?: 'compact' } = {}) {
  const result = new Intl.NumberFormat('en', { maximumFractionDigits: notation ? 1 : 20, notation }).format(Number(roundTokenValue(value)));
  return symbol ? `${result}${NBSP}${symbol}` : result;
}
