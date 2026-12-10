import BigNumber from 'bignumber.js';
import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import type {
  CustomConfiguration,
  NetworkFeeConfiguration,
  NetworkFeeSpeed,
} from 'src/shared/types/TransactionConfiguration';
import { commonToBase } from 'src/shared/units/convert';
import { gweiToWei, weiToGweiStr } from 'src/shared/units/formatGasPrice';
import { getEffectiveGasPrice } from './getEffectiveGasPrice';
import type { CustomFormDefaults } from './NetworkFeeCustomForm';

type EvmFeeTransaction = {
  gas?: string | null;
  gasPrice?: string | null;
  maxFee?: string | null;
  maxPriorityFee?: string | null;
};
type FeeAmount = {
  quantity?: string;
  value?: number | null;
  usdValue?: number | null;
  currency?: string;
};
export type NetworkFeeQuote = {
  networkFee: { free: boolean; gasUsed?: number | null; amount: FeeAmount | null; fungible?: unknown } | null;
  transactionSwap: { evm: EvmFeeTransaction | null } | null;
  transactionApprove?: { evm: EvmFeeTransaction | null } | null;
};

const numberFromHex = (value: string | null | undefined) =>
  value == null || value === '' ? null : new BigNumber(value).toNumber();

export function getBaseFee(prices: ChainGasPrice | null): number | null {
  return prices?.fast.eip1559?.baseFee ?? prices?.fast.optimistic?.underlying.eip1559?.baseFee ?? null;
}

export function getSwapOriginalEffectiveGasPrice(
  quote: NetworkFeeQuote | null,
  baseFee: number | null,
): number | null {
  const evm = quote?.transactionSwap?.evm;
  return evm
    ? getEffectiveGasPrice(
        {
          gasPrice: numberFromHex(evm.gasPrice),
          maxFee: numberFromHex(evm.maxFee),
          maxPriorityFee: numberFromHex(evm.maxPriorityFee),
        },
        baseFee,
      )
    : null;
}

export function getPresetEffectiveGasPrice(
  speed: Exclude<NetworkFeeSpeed, 'custom'>,
  prices: ChainGasPrice | null,
  baseFee: number | null,
): number | null {
  const selected = prices?.[speed];
  if (!selected) return null;
  const eip1559 = selected.eip1559 ?? selected.optimistic?.underlying.eip1559;
  const classic = selected.classic ?? selected.optimistic?.underlying.classic;
  return getEffectiveGasPrice(
    {
      gasPrice: eip1559 ? null : classic,
      maxFee: eip1559?.maxFee,
      maxPriorityFee: eip1559?.priorityFee,
    },
    baseFee,
  );
}

export function getConfigurationEffectiveGasPrice(
  fee: CustomConfiguration['networkFee'],
  prices: ChainGasPrice | null,
  baseFee: number | null,
): number | null {
  if (fee.speed !== 'custom') return getPresetEffectiveGasPrice(fee.speed, prices, baseFee);
  return getEffectiveGasPrice(
    {
      gasPrice: fee.customClassicGasPrice,
      maxFee: fee.custom1559GasPrice?.maxFee,
      maxPriorityFee: fee.custom1559GasPrice?.priorityFee,
    },
    baseFee,
  );
}

export function getNetworkFeeRatio(
  quote: NetworkFeeQuote | null,
  effectiveGasPrice: number | null,
  baseFee: number | null,
): number {
  const original = getSwapOriginalEffectiveGasPrice(quote, baseFee);
  return original && original > 0 && effectiveGasPrice && effectiveGasPrice > 0
    ? effectiveGasPrice / original
    : 1;
}

export const getSwapOriginalGasLimit = (quote: NetworkFeeQuote | null) =>
  numberFromHex(quote?.transactionSwap?.evm?.gas);

const hexToGwei = (value: string | null | undefined) =>
  value ? weiToGweiStr(new BigNumber(value).toFixed()) : null;

export function getCustomFormDefaults(quote: NetworkFeeQuote | null): CustomFormDefaults {
  const evm = quote?.transactionSwap?.evm;
  return {
    priorityFee: hexToGwei(evm?.maxPriorityFee),
    maxFee: hexToGwei(evm?.maxFee),
    baseFee: hexToGwei(evm?.gasPrice),
    gasLimit: evm?.gas ? new BigNumber(evm.gas).toFixed() : null,
  };
}

export function getCustomExpectedFeeRatio(
  quote: NetworkFeeQuote | null,
  effectiveGasPrice: number | null,
  baseFee: number | null,
): number {
  return getNetworkFeeRatio(quote, effectiveGasPrice, baseFee);
}

export function getExpectedGasForQuote(
  quote: NetworkFeeQuote | null,
  baseFee: number | null,
  decimals: number | null,
): number | null {
  let gas = quote?.networkFee?.gasUsed;
  if (!(typeof gas === 'number' && gas > 0)) {
    const quantity = quote?.networkFee?.amount?.quantity;
    const price = getSwapOriginalEffectiveGasPrice(quote, baseFee);
    if (!quantity || decimals == null || !price || price <= 0) return null;
    const calculated = commonToBase(quantity, decimals).div(price);
    gas = calculated.isFinite() && calculated.gt(0) ? calculated.toNumber() : null;
  }
  if (gas == null) return null;
  const limit = getSwapOriginalGasLimit(quote);
  return limit && limit > 0 ? Math.min(gas, limit) : gas;
}

export function getCustomMaxFeeRatio(
  quote: NetworkFeeQuote | null,
  maxFeePerGas: number | null,
  gasLimit: number | null,
  baseFee: number | null,
  decimals: number | null,
): number {
  const expected = getExpectedGasForQuote(quote, baseFee, decimals);
  const originalLimit = getSwapOriginalGasLimit(quote);
  const denominator = !quote?.transactionApprove?.evm && expected && expected > 0 ? expected : originalLimit;
  const limitRatio = gasLimit != null && denominator && denominator > 0 ? gasLimit / denominator : 1;
  return getNetworkFeeRatio(quote, maxFeePerGas, baseFee) * limitRatio;
}

export type ScalableNetworkFee = {
  free: boolean;
  amount: ({ quantity: string; value: number | null; usdValue: number | null } & Record<string, unknown>) | null;
};

export function scaleNetworkFee<T extends ScalableNetworkFee>(fee: T, ratio: number | null): T {
  if (fee.free || !fee.amount || ratio == null || !Number.isFinite(ratio) || ratio <= 0 || ratio === 1) return fee;
  return {
    ...fee,
    amount: {
      ...fee.amount,
      quantity: new BigNumber(fee.amount.quantity).times(ratio).toFixed(),
      value: fee.amount.value == null ? fee.amount.value : fee.amount.value * ratio,
      usdValue: fee.amount.usdValue == null ? fee.amount.usdValue : fee.amount.usdValue * ratio,
    },
  };
}

export function getNetworkFeeRatioForConfiguration(
  quote: NetworkFeeQuote | null,
  fee: NetworkFeeConfiguration,
  prices: ChainGasPrice | null,
  baseFee: number | null,
): number {
  return getNetworkFeeRatio(quote, getConfigurationEffectiveGasPrice(fee, prices, baseFee), baseFee);
}

const gweiValue = (value: string | null | undefined) => {
  if (!value) return null;
  const number = Number(value);
  return Number.isFinite(number) ? gweiToWei(number) : null;
};

export function getCustomFeeRatioFromDefaults(
  quote: NetworkFeeQuote | null,
  defaults: CustomFormDefaults | undefined,
  isEip1559: boolean,
  baseFee: number | null,
): number | null {
  if (!quote || !defaults) return null;
  const price = isEip1559
    ? getEffectiveGasPrice(
        { maxFee: gweiValue(defaults.maxFee), maxPriorityFee: gweiValue(defaults.priorityFee) },
        baseFee,
      )
    : gweiValue(defaults.baseFee);
  return price == null ? null : getNetworkFeeRatio(quote, price, baseFee);
}
