import BigNumber from 'bignumber.js';
export const GWEI_DECIMALS = 9;
export const weiToGwei = (value: string | number) => new BigNumber(value).shiftedBy(-GWEI_DECIMALS).toNumber();
export const weiToGweiStr = (value: string | number) => new BigNumber(value).shiftedBy(-GWEI_DECIMALS).toFixed();
export const gweiToWei = (value: string | number) => new BigNumber(value).shiftedBy(GWEI_DECIMALS).toNumber();
export const gweiToWeiStr = (value: string | number) => new BigNumber(value).shiftedBy(GWEI_DECIMALS).toFixed();
export const formatGasPrice = (value: string | number) => `${weiToGweiStr(value)} Gwei`;
