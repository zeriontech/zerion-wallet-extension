import type { NetworkFeeConfiguration } from './types/TransactionConfiguration';
import type { NetworkFeePreferences, SavedCustomNetworkFee } from './types/NetworkFeePreference';

export const CUSTOM_NETWORK_FEE_TTL = 86400000;
const preset = (speed: 'fast' | 'average'): NetworkFeeConfiguration => ({ speed, custom1559GasPrice: null, customClassicGasPrice: null, gasLimit: null });
const customConfig = (value: SavedCustomNetworkFee): NetworkFeeConfiguration | null =>
  value.maxFee != null && value.priorityFee != null
    ? { speed: 'custom', custom1559GasPrice: { maxFee: value.maxFee, priorityFee: value.priorityFee }, customClassicGasPrice: null, gasLimit: null }
    : value.gasPrice != null
      ? { speed: 'custom', custom1559GasPrice: null, customClassicGasPrice: value.gasPrice, gasLimit: null }
      : null;

export function resolveSavedNetworkFee(preferences: NetworkFeePreferences | undefined, chainId: string, now = Date.now()): NetworkFeeConfiguration | null {
  const saved = preferences?.[chainId];
  if (!saved) return null;
  const custom = saved.custom && now - saved.custom.savedAt < CUSTOM_NETWORK_FEE_TTL ? customConfig(saved.custom) : null;
  if (custom && saved.customActive !== false) return custom;
  return custom ? { ...preset(saved.preset), custom1559GasPrice: custom.custom1559GasPrice, customClassicGasPrice: custom.customClassicGasPrice } : preset(saved.preset);
}
export function withSavedNetworkFee(preferences: NetworkFeePreferences | undefined, chainId: string, configuration: NetworkFeeConfiguration, now = Date.now()) {
  const current = preferences || {};
  if (configuration.speed !== 'custom') return { ...current, [chainId]: { ...current[chainId], preset: configuration.speed, customActive: false } };
  const custom = configuration.custom1559GasPrice
    ? { ...configuration.custom1559GasPrice, savedAt: now }
    : configuration.customClassicGasPrice != null ? { gasPrice: configuration.customClassicGasPrice, savedAt: now } : null;
  return custom ? { ...current, [chainId]: { preset: current[chainId]?.preset || 'fast', custom, customActive: true } } : current;
}
