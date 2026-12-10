import BigNumber from 'bignumber.js';

export type InputKind = 'token' | 'currency';

export function resolveTokenValue(value: string, kind: InputKind, price: number | null): string {
  if (kind === 'token' || !price) return value;
  const amount = new BigNumber(value);
  return amount.isNaN() ? value : amount.div(price).toFixed();
}

export function resolveInputAmount({
  rawValue,
  inputKind,
  price,
  balance,
  isMax,
}: {
  rawValue: string;
  inputKind: InputKind;
  price: number | null;
  balance: string | null;
  isMax: boolean;
}): string {
  if (!rawValue) return rawValue;
  return isMax && balance != null ? balance : resolveTokenValue(rawValue, inputKind, price);
}

export function convertOnToggle(
  value: string,
  from: InputKind,
  to: InputKind,
  price: number | null,
): string {
  if (!value || !price || from === to) return value;
  const amount = new BigNumber(value);
  if (!amount.isFinite() || amount.isZero()) return value;
  if (from === 'token') return amount.times(price).dp(2, BigNumber.ROUND_HALF_UP).toFixed();
  const tokens = amount.div(price);
  const absolute = tokens.abs();
  if (absolute.gte(1000)) return tokens.dp(0, BigNumber.ROUND_DOWN).toFixed();
  if (absolute.gte(1)) return tokens.dp(3, BigNumber.ROUND_HALF_UP).toFixed();
  return tokens.sd(3, BigNumber.ROUND_HALF_UP).toFixed();
}
