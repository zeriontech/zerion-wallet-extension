import { useMemo } from 'react';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { useAddressBook } from 'src/ui/features/address-book';
import { useWalletsMetaByChunks } from 'src/ui/shared/requests/useWalletsMetaByChunks';
import { useReceiverAddressItems } from './useReceiverAddressItems';
export function useReceiverDisplayName(address: string | null | undefined) {
  const normalized = address ? normalizeAddress(address) : null;
  const { find } = useAddressBook();
  const { walletItems, watchlistItems } = useReceiverAddressItems();
  const { data } = useWalletsMetaByChunks({ addresses: normalized ? [normalized] : [], enabled: Boolean(normalized), suspense: false, useErrorBoundary: false, staleTime: 600_000 });
  return useMemo(() => {
    const entry = normalized ? find(normalized) : null;
    const wallet = normalized ? [...walletItems, ...watchlistItems].find((item) => item.address === normalized) : null;
    const meta = data?.at(0);
    return { addressBookName: entry?.name || null, walletName: wallet?.name || null, handle: meta?.identities?.[0]?.handle || null, avatarUrl: meta?.nft?.previewUrl || null, isInAddressBook: Boolean(entry) };
  }, [normalized, find, walletItems, watchlistItems, data]);
}
export function useReceiverName(address: string | null | undefined): string | null {
  const { addressBookName, walletName, handle } = useReceiverDisplayName(address);
  return addressBookName || walletName || handle || null;
}
