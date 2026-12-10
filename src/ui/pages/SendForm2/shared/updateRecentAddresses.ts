import { normalizeAddress } from 'src/shared/normalizeAddress';

export function updateRecentAddresses(to: string, recent: string[]): string[] {
  const address = normalizeAddress(to);
  const index = recent.findIndex((item) => item === address);
  return index < 0
    ? [address, ...recent.slice(0, 15)]
    : [address, ...recent.slice(0, index), ...recent.slice(index + 1, 16)];
}
