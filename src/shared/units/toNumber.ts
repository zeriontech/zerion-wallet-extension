import BigNumber from 'bignumber.js';
export const toNumber = (value: BigNumber.Value) => new BigNumber(value).toNumber();
