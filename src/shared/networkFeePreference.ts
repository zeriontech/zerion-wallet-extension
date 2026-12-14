import type {
  NetworkFeeConfiguration,
  NetworkFeeSpeed,
} from 'src/shared/types/TransactionConfiguration';
import type {
  NetworkFeePreferences,
  SavedCustomNetworkFee,
} from 'src/shared/types/NetworkFeePreference';

/**
 * How long an explicit network-fee pick stays in effect: a Custom entry or a
 * non-default preset (Slow). Fast is the default and never expires.
 */
export const NETWORK_FEE_PREFERENCE_TTL = 24 * 60 * 60 * 1000;

const PRESET_CONFIGURATION: Record<Exclude<NetworkFeeSpeed, 'custom'>, NetworkFeeConfiguration> = {
  fast: {
    speed: 'fast',
    custom1559GasPrice: null,
    customClassicGasPrice: null,
    gasLimit: null,
  },
  average: {
    speed: 'average',
    custom1559GasPrice: null,
    customClassicGasPrice: null,
    gasLimit: null,
  },
};

function toCustomNetworkFeeConfiguration(
  custom: SavedCustomNetworkFee,
): NetworkFeeConfiguration | null {
  if (custom.maxFee != null && custom.priorityFee != null) {
    return {
      speed: 'custom',
      custom1559GasPrice: {
        maxFee: custom.maxFee,
        priorityFee: custom.priorityFee,
      },
      customClassicGasPrice: null,
      // Gas limit is transaction-specific and is always re-estimated.
      gasLimit: null,
    };
  }
  if (custom.gasPrice != null) {
    return {
      speed: 'custom',
      custom1559GasPrice: null,
      customClassicGasPrice: custom.gasPrice,
      gasLimit: null,
    };
  }
  return null;
}

/**
 * Resolve the network-fee level to start a transaction with on `chainId`.
 * An active Custom entry wins while it is younger than 24 hours. Otherwise the
 * last picked preset applies for 24 hours after it was picked; a non-default
 * preset without a timestamp (records saved before presets expired) counts as
 * expired, so the chain falls back to the default Fast. A Custom entry that
 * was deactivated by picking a preset is still returned alongside that preset
 * (for up to 24 hours) so the custom form can show the values the user
 * entered.
 */
export function resolveSavedNetworkFee(
  preferences: NetworkFeePreferences | undefined,
  chainId: string,
  now = Date.now(),
): NetworkFeeConfiguration | null {
  const saved = preferences?.[chainId];
  if (!saved) {
    return null;
  }
  const custom =
    saved.custom && now - saved.custom.savedAt < NETWORK_FEE_PREFERENCE_TTL
      ? toCustomNetworkFeeConfiguration(saved.custom)
      : null;
  if (custom && saved.customActive !== false) {
    return custom;
  }
  const preset =
    saved.presetSavedAt != null && now - saved.presetSavedAt < NETWORK_FEE_PREFERENCE_TTL
      ? PRESET_CONFIGURATION[saved.preset]
      : PRESET_CONFIGURATION.fast;
  if (custom) {
    return {
      ...preset,
      custom1559GasPrice: custom.custom1559GasPrice,
      customClassicGasPrice: custom.customClassicGasPrice,
      gasLimit: null,
    };
  }
  return preset;
}

function toSavedCustomNetworkFee(
  configuration: NetworkFeeConfiguration,
  savedAt: number,
): SavedCustomNetworkFee | null {
  if (configuration.custom1559GasPrice) {
    return {
      maxFee: configuration.custom1559GasPrice.maxFee,
      priorityFee: configuration.custom1559GasPrice.priorityFee,
      savedAt,
    };
  }
  if (configuration.customClassicGasPrice != null) {
    return {
      gasPrice: configuration.customClassicGasPrice,
      savedAt,
    };
  }
  return null;
}

/**
 * Apply a picked configuration to the per-chain preference map.
 * Preset picks replace the whole entry, which also clears any Custom entry for
 * that chain. Custom picks keep the existing preset as the post-expiry fallback.
 */
export function withSavedNetworkFee(
  preferences: NetworkFeePreferences | undefined,
  chainId: string,
  configuration: NetworkFeeConfiguration,
  now = Date.now(),
): NetworkFeePreferences {
  const current = preferences ?? {};
  if (configuration.speed !== 'custom') {
    return {
      ...current,
      [chainId]: {
        ...current[chainId],
        preset: configuration.speed,
        presetSavedAt: now,
        customActive: false,
      },
    };
  }
  const custom = toSavedCustomNetworkFee(configuration, now);
  if (!custom) {
    return current;
  }
  return {
    ...current,
    [chainId]: {
      preset: current[chainId]?.preset ?? 'fast',
      custom,
      customActive: true,
    },
  };
}
