import BigNumber from 'bignumber.js';
import { minus } from '../../typography';
import { CURRENCIES, resolveOptions } from '../../../modules/currency/currencies';

export function formatCurrencyValue(value: BigNumber.Value, locale: string, currency: string, options: Intl.NumberFormatOptions | null = null) {
  const number = Number(value);
  if (Number.isNaN(number)) return '–';
  const abs = Math.abs(number);
  const currencyConfig = CURRENCIES[currency];
  const resolved = resolveOptions(number, currencyConfig || null, options);
  let shown = abs;
  let amountOptions: Intl.NumberFormatOptions = {};
  const plainCurrency = !resolved || ['minimumFractionDigits', 'maximumFractionDigits', 'minimumSignificantDigits', 'maximumSignificantDigits'].every((key) => resolved[key as keyof Intl.NumberFormatOptions] == null);
  if (!options && plainCurrency) {
    if (abs > 0 && abs < 1) {
      const power = Math.ceil(Math.log10(abs)) - 1;
      shown = Math.max(Number((Math.round(abs / 10 ** power) * 10 ** power).toFixed(Math.max(0, -power))), 0.001);
    }
    amountOptions = { minimumFractionDigits: abs === 0 ? 0 : 2, maximumFractionDigits: abs >= 1 ? 2 : 20 };
  }
  const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency, ...(resolved || {}), ...amountOptions });
  const formatted = currencyConfig?.modifyParts
    ? currencyConfig.modifyParts(formatter.formatToParts(shown)).map(({ value }) => value).join('')
    : formatter.format(shown);
  return `${number < 0 ? minus : ''}${formatted}`;
}
export function formatCurrencyToParts(value: BigNumber.Value, locale: string, currency: string, options: Intl.NumberFormatOptions | null = null) {
  const config = CURRENCIES[currency];
  const parts = new Intl.NumberFormat(locale, { style: 'currency', currency, ...(resolveOptions(Number(value), config || null, options) || {}) }).formatToParts(Number(value));
  return config?.modifyParts ? config.modifyParts(parts) : parts;
}
