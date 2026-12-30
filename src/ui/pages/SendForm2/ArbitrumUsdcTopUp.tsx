import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import type { SendFormState2 } from './types';

/**
 * Bitpont currently has no verified BNB Smart Chain → Arbitrum USDT → USDC
 * route in its public route catalogue. Keep this optional surface hidden until
 * a specific route and fresh quote are available.
 */
export function ArbitrumUsdcTopUp(_props: {
  wallet: ExternallyOwnedAccount;
  sender: string;
  network: NetworkInfo | null;
  source: NetworkInfo | null;
  formState: SendFormState2;
  positions: readonly unknown[];
}) {
  return null;
}
