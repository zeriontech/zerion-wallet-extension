import BigNumber from 'bignumber.js';

export function normalizeNumberValue(value: BigNumber.Value): BigNumber.Value {
  return typeof value === 'string' && /^0x[0-9a-f]+$/i.test(value) ? BigInt(value).toString() : value;
}
export const baseToCommon = (value: BigNumber.Value, decimals: number) => new BigNumber(normalizeNumberValue(value)).shiftedBy(-decimals);
export const commonToBase = (value: BigNumber.Value, decimals: number) => new BigNumber(normalizeNumberValue(value)).shiftedBy(decimals);
