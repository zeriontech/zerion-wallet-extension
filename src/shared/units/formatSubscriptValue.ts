import { CURRENCIES } from '../../modules/currency/currencies';
const digits = '₀₁₂₃₄₅₆₇₈₉';
const subscript = (value: number) => String(value).replace(/\d/g, (digit) => digits[Number(digit)]);
export const countLeadingZeros = (value: number) => -Math.floor(Math.log10(value)) - 1;
export function formatSubscriptValue(value: number, locale: string, currency: string, significantDigits: number) {
  const exponent = Math.floor(Math.log10(value));
  const significant = (value / 10 ** exponent).toPrecision(significantDigits).replace('.', '').replace(/0+$/, '');
  const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const zero = CURRENCIES[currency]?.modifyParts
    ? CURRENCIES[currency].modifyParts!(formatter.formatToParts(0)).map(({ value }) => value).join('')
    : formatter.format(0);
  const separator = zero.match(/0(\D)\d/)?.[1] || '.';
  return zero.replace(/0\D\d+/, `0${separator}0${subscript(-exponent - 1)}${significant}`);
}
