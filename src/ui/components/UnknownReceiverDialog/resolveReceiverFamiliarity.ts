import { normalizeAddress } from 'src/shared/normalizeAddress';
export type ReceiverFamiliarity = 'known' | 'unknown';
export function resolveReceiverFamiliarity({
  to,
  myWalletAddresses,
  watchlistAddresses,
  addressBookAddresses,
}: {
  to: string | null | undefined;
  myWalletAddresses: string[];
  watchlistAddresses: string[];
  addressBookAddresses: string[];
}): ReceiverFamiliarity {
  if (!to) return 'unknown';
  const target = normalizeAddress(to);
  const includes = (addresses: string[]) =>
    addresses.some((address) => normalizeAddress(address) === target);
  return includes(myWalletAddresses) || includes(watchlistAddresses) || includes(addressBookAddresses)
    ? 'known'
    : 'unknown';
}
