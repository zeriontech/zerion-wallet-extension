import { BigNumber, type BigNumberish } from '@ethersproject/bignumber';
import { hexValue, isHexString } from '@ethersproject/bytes';

export function valueToHex(value: BigNumberish, transformEmptyString = false): string {
  if (isHexString(value)) return value as string;
  if (value === '') return transformEmptyString ? '0x' : '';
  return hexValue(typeof value === 'string' || BigNumber.isBigNumber(value) ? BigNumber.from(value) : value);
}
