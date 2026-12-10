import { debounce } from 'moderndash';
import { PLATFORM } from 'src/env/config';
import { equal } from 'src/modules/fast-deep-equal';
import { PersistentStore } from 'src/modules/persistent-store';
import { getRemoteConfigValue } from 'src/modules/remote-config';
import type { RemoteConfig } from 'src/modules/remote-config';
import { difference } from 'src/shared/difference';
import { removeEmptyValues } from 'src/shared/removeEmptyValues';
import type { NetworkFeePreferences } from 'src/shared/types/NetworkFeePreference';
import type { WalletNameFlag } from './model/WalletNameFlag';

interface Expiration { expires: null | number; }
interface ProviderInjection { '<all_urls>'?: Expiration; [origin: string]: Expiration | undefined; }
export interface State {
  recognizableConnectButtons?: boolean;
  providerInjection?: ProviderInjection;
  autoLockTimeout?: number | 'none';
  analyticsEnabled?: boolean | null;
  bluetoothSupportEnabled?: boolean | null;
  walletNameFlags?: Record<string, WalletNameFlag[] | undefined>;
  networkFeeByChain?: NetworkFeePreferences;
  hiddenFungibleIds?: string[];
  hasSeenHideTokenHint?: boolean;
  hyperliquidFeeProtection?: boolean;
}

function keyChanges<T extends object>(current?: T, previous?: T) {
  const now = Object.keys(current ?? {});
  const before = Object.keys(previous ?? {});
  return [difference(now, before), difference(before, now)] as const;
}
export function getWalletNameFlagsChange(state: State, previous: State) {
  const [enabled, disabled] = keyChanges(state.walletNameFlags, previous.walletNameFlags);
  return { enabled, disabled };
}
export function getProviderInjectionChange(state: State, previous: State) {
  const [paused, unpaused] = keyChanges(state.providerInjection, previous.providerInjection);
  return { paused, unpaused };
}

export class GlobalPreferences extends PersistentStore<State> {
  private defaults: Required<State> = {
    recognizableConnectButtons: true,
    providerInjection: {},
    autoLockTimeout: 43_200_000,
    analyticsEnabled: PLATFORM === 'firefox' ? null : true,
    bluetoothSupportEnabled: null,
    walletNameFlags: {},
    networkFeeByChain: {},
    hiddenFungibleIds: [],
    hasSeenHideTokenHint: false,
    hyperliquidFeeProtection: true,
  };

  private async updateDefaults() {
    const flags = getRemoteConfigValue('extension_wallet_name_flags') as RemoteConfig['extension_wallet_name_flags'];
    if (flags) this.defaults.walletNameFlags = flags;
  }

  async initialize() {
    await this.ready();
    void this.updateDefaults();
  }

  refresh = debounce(() => this.initialize(), 300_000);

  async getPreferences(): Promise<Required<State>> {
    this.refresh();
    const stored = removeEmptyValues(await this.getSavedState());
    return {
      ...this.defaults,
      ...stored,
      walletNameFlags: { ...this.defaults.walletNameFlags, ...stored.walletNameFlags },
    };
  }

  setPreferences(preferences: Partial<State>) {
    this.setState((stored) => {
      const merged: State = {
        ...this.defaults,
        ...stored,
        ...preferences,
        walletNameFlags: {
          ...this.defaults.walletNameFlags,
          ...stored.walletNameFlags,
          ...preferences.walletNameFlags,
        },
      };
      for (const key of Object.keys(merged) as (keyof State)[]) {
        if (equal(merged[key], this.defaults[key])) delete merged[key];
      }
      if (merged.walletNameFlags) {
        for (const origin of Object.keys(merged.walletNameFlags)) {
          if (equal(merged.walletNameFlags[origin], this.defaults.walletNameFlags[origin])) {
            delete merged.walletNameFlags[origin];
          }
        }
      }
      return merged;
    });
  }
}

export const globalPreferences = new GlobalPreferences({}, 'globalPreferences');
