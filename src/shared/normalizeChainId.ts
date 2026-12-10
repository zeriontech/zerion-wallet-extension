import type { BigNumber } from '@ethersproject/bignumber';
import { valueToHex } from './units/valueToHex';

export const normalizeChainId = (value: string | number | bigint | BigNumber) =>
  valueToHex(typeof value === 'string' ? value.trim() : value).toLowerCase();
