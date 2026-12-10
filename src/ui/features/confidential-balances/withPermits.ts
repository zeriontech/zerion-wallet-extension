import { HTTPError } from 'ky';
import type { SignedPermit } from 'src/modules/zerion-api/requests/wallet-prepare-permits';
import { walletPort } from 'src/ui/shared/channels';
import { invalidateConfidentialPermits } from './useConfidentialPermits';

export async function withPermits<T>(
  permits: SignedPermit[],
  request: (permits: SignedPermit[] | undefined) => Promise<T>,
): Promise<T> {
  if (!permits.length) return request(undefined);
  try {
    return await request(permits);
  } catch (error) {
    if (!(error instanceof HTTPError) || error.response.status !== 401) throw error;
    const addresses = new Set(permits.map(({ address }) => address));
    await Promise.all(
      [...addresses].map((address) =>
        walletPort.request('clearConfidentialPermits', { address }),
      ),
    );
    invalidateConfidentialPermits();
    return request(undefined);
  }
}
