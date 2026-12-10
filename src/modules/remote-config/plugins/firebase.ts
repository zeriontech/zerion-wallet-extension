import ky from 'ky';
import { debounce } from 'moderndash';
import { PROXY_URL } from 'src/env/config';
import type { ConfigPlugin } from '../ConfigPlugin';
import { registerPromise } from '../pluginSystem';
import type { RemoteConfig } from '../types';

const defaults: RemoteConfig = {
  extension_wallet_name_flags: {},
  extension_uninstall_link: '',
  extension_loyalty_enabled: true,
  extension_asset_page_enabled: true,
  zerion_fee_learn_more_link: '',
  fee_comparison_config: [],
  premium_page_feedback_link: '',
  quotes_refetch_interval: 20_000,
  tx_polling_preferences: { interval_ms: 1_000, max_attempts: 60 },
  swap_form_balance_pulling_params: { interval_ms: 1_000, max_attempts: 10 },
};

const keys = Object.keys(defaults) as (keyof RemoteConfig)[];

export async function fetchRemoteConfig<Key extends keyof RemoteConfig>(selected: Key[]) {
  const search = new URLSearchParams(selected.map((key) => ['key', key]));
  return ky
    .get(new URL(`remote-config?${search}`, PROXY_URL), { timeout: 30_000, retry: 2 })
    .json<Pick<RemoteConfig, Key>>();
}

let current: Partial<RemoteConfig> | undefined;
let resolveReady: (() => void) | undefined;

function hasKnownValue(value: Partial<RemoteConfig> | undefined) {
  return Boolean(value && keys.some((key) => key in value));
}

export const firebase: ConfigPlugin & { refresh(): void } = {
  onRegister() {
    registerPromise(
      'firebaseRemoteConfig',
      new Promise<void>((resolve) => {
        resolveReady = resolve;
      }),
    );
  },
  initialize() {
    void fetchRemoteConfig(keys).then((value) => {
      current = value;
      resolveReady?.();
    });
  },
  refresh: debounce(() => firebase.initialize(), 300_000),
  get(key: keyof RemoteConfig) {
    firebase.refresh();
    return { value: (hasKnownValue(current) ? current : defaults)[key] };
  },
};
