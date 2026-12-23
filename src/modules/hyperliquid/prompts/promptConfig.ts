import ky from 'ky';
import { PROXY_URL } from 'src/env/config';
import type { HyperliquidPerpsConfig } from '../hooks/usePerpsRemoteConfig';
import type { HyperliquidPromptKind } from './pickPrompt';
import { normalizeReferralCode } from '../referral/referralOffer';

interface ConfigResponse {
  hyperliquid_perps_config?: HyperliquidPerpsConfig;
  extension_hyperliquid_referral_prompt_enabled?: boolean;
  extension_hyperliquid_trade_prompt_enabled?: boolean;
}

export interface HyperliquidPromptConfig {
  referralCode: string | null;
  /** One switch per prompt. Each is off until the remote config turns it on. */
  enabled: Record<HyperliquidPromptKind, boolean>;
}

const CONFIG_KEYS = [
  'hyperliquid_perps_config',
  'extension_hyperliquid_referral_prompt_enabled',
  'extension_hyperliquid_trade_prompt_enabled',
] satisfies (keyof ConfigResponse)[];

/** Fetched for every check, not cached, so that a switch works as a kill switch */
export async function fetchHyperliquidPromptConfig(): Promise<HyperliquidPromptConfig> {
  const params = new URLSearchParams(CONFIG_KEYS.map((key) => ['key', key]));
  const response = await ky
    .get(new URL(`remote-config?${params}`, PROXY_URL), { timeout: 30000, retry: 2 })
    .json<ConfigResponse>();
  return {
    referralCode: normalizeReferralCode(response.hyperliquid_perps_config?.referralCode),
    enabled: {
      referral: response.extension_hyperliquid_referral_prompt_enabled === true,
      trade: response.extension_hyperliquid_trade_prompt_enabled === true,
    },
  };
}
