import { isNumeric } from 'src/shared/isNumeric';
import type { CustomConfiguration, NetworkFeeConfiguration, NetworkFeeSpeed } from 'src/shared/types/TransactionConfiguration';
import { gweiToWei, weiToGwei } from 'src/shared/units/formatGasPrice';

type NetworkFeeSubset = Partial<Record<'maxFee' | 'maxPriorityFee' | 'gasPrice' | 'gasLimit' | 'nonce' | 'slippage', string>> & { networkFeeSpeed?: NetworkFeeSpeed };

export const CLEARED_NETWORK_FEE_OVERRIDES = {
  networkFeeSpeed: undefined,
  maxPriorityFee: undefined,
  maxFee: undefined,
  gasPrice: undefined,
  gasLimit: undefined,
} as const;

export function toConfiguration(state: NetworkFeeSubset, saved: NetworkFeeConfiguration | null = null): CustomConfiguration {
  const custom = state.networkFeeSpeed === 'custom';
  const valid = (value?: string) => value && isNumeric(value);
  const networkFee: NetworkFeeConfiguration = state.networkFeeSpeed ? {
    speed: state.networkFeeSpeed,
    custom1559GasPrice: custom
      ? valid(state.maxFee) && valid(state.maxPriorityFee)
        ? { maxFee: gweiToWei(state.maxFee!), priorityFee: gweiToWei(state.maxPriorityFee!) }
        : null
      : saved?.custom1559GasPrice ?? null,
    customClassicGasPrice: custom
      ? valid(state.gasPrice) ? gweiToWei(state.gasPrice!) : null
      : saved?.customClassicGasPrice ?? null,
    gasLimit: custom ? state.gasLimit || null : null,
  } : saved ?? { speed: 'fast', custom1559GasPrice: null, customClassicGasPrice: null, gasLimit: null };
  return {
    networkFee,
    slippage: state.slippage != null && isNumeric(state.slippage) ? Number(state.slippage) : null,
    nonce: valid(state.nonce) ? state.nonce! : null,
  };
}

export function fromConfiguration(configuration: CustomConfiguration): NetworkFeeSubset {
  const custom = configuration.networkFee.speed === 'custom';
  const gwei = (value: number | null | undefined) => value == null ? '' : String(weiToGwei(value));
  return {
    networkFeeSpeed: configuration.networkFee.speed === 'fast' ? undefined : configuration.networkFee.speed,
    maxFee: custom ? gwei(configuration.networkFee.custom1559GasPrice?.maxFee) : undefined,
    maxPriorityFee: custom ? gwei(configuration.networkFee.custom1559GasPrice?.priorityFee) : undefined,
    gasPrice: custom ? gwei(configuration.networkFee.customClassicGasPrice) : undefined,
    gasLimit: custom ? configuration.networkFee.gasLimit || undefined : undefined,
    nonce: configuration.nonce ? BigInt(configuration.nonce).toString() : undefined,
    slippage: configuration.slippage == null ? undefined : String(configuration.slippage),
  };
}
