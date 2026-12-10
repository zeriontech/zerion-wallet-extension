import { normalizeAddress } from 'src/shared/normalizeAddress';

export function getBridgeReceiverAddress({ address, to }: { address: string; to: string | null | undefined }): string | null {
  return to && normalizeAddress(to) !== normalizeAddress(address) ? to : null;
}
