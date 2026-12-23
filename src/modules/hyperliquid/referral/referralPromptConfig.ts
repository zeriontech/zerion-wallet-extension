import ky from 'ky';
import { PROXY_URL } from 'src/env/config';
import type { HyperliquidPerpsConfig } from '../hooks/usePerpsRemoteConfig';
import { normalizeReferralCode } from './referralOffer';

interface ConfigResponse {
  hyperliquid_perps_config?: HyperliquidPerpsConfig;
  extension_hyperliquid_referral_prompt_enabled?: boolean;
}

export interface ReferralPromptConfig {
  code: string | null;
  /** Off until the remote config turns it on */
  enabled: boolean;
}

const CONFIG_KEYS = [
  'hyperliquid_perps_config',
  'extension_hyperliquid_referral_prompt_enabled',
] satisfies (keyof ConfigResponse)[];

/** Fetched for every check, not cached, so that the switch works as a kill switch */
export async function fetchReferralPromptConfig(): Promise<ReferralPromptConfig> {
  const params = new URLSearchParams(CONFIG_KEYS.map((key) => ['key', key]));
  const response = await ky
    .get(new URL(`remote-config?${params}`, PROXY_URL), { timeout: 30000, retry: 2 })
    .json<ConfigResponse>();
  return {
    code: normalizeReferralCode(response.hyperliquid_perps_config?.referralCode),
    enabled: response.extension_hyperliquid_referral_prompt_enabled === true,
  };
}
