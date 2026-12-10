import { useMemo } from 'react';
import { useReceiverAddressItems } from 'src/ui/components/ReceiverAddressDialog/useReceiverAddressItems';
import { resolveReceiverFamiliarity, type ReceiverFamiliarity } from './resolveReceiverFamiliarity';
export function useReceiverFamiliarity(to: string | null | undefined): ReceiverFamiliarity {
  const { walletItems, watchlistItems, addressBookItems } = useReceiverAddressItems();
  return useMemo(() => resolveReceiverFamiliarity({ to, myWalletAddresses: walletItems.map(({ address }) => address), watchlistAddresses: watchlistItems.map(({ address }) => address), addressBookAddresses: addressBookItems.map(({ address }) => address) }), [to, walletItems, watchlistItems, addressBookItems]);
}
