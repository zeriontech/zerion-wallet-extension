import BigNumber from 'bignumber.js';
import { FLOAT_INPUT_PATTERN } from 'src/ui/shared/forms/inputs';

const amountPattern = new RegExp(`^${FLOAT_INPUT_PATTERN}$`);

export function isAmountEntered(value: string | null | undefined): boolean {
  return Boolean(value && amountPattern.test(value));
}

export function isZeroAmount(value: string | null | undefined): boolean {
  return isAmountEntered(value) && new BigNumber(value as string).isZero();
}
