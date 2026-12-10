import BigNumber from 'bignumber.js';
import { formatCurrencyValue } from './formatCurrencyValue';

export function formatCurrencyValueExtra(value: BigNumber.Value, locale: string, currency: string, { zeroRoundingFallback }: { zeroRoundingFallback?: number } = {}) {
  const formatted = formatCurrencyValue(value, locale, currency);
  if (!zeroRoundingFallback || formatted !== formatCurrencyValue(0, locale, currency) || new BigNumber(value).isZero()) return formatted;
  while (Math.abs(Number(value)) >= zeroRoundingFallback && zeroRoundingFallback < 10) zeroRoundingFallback *= 10;
  return `<${formatCurrencyValue(zeroRoundingFallback, locale, currency, { minimumFractionDigits: 0, maximumFractionDigits: 20 })}`;
}
