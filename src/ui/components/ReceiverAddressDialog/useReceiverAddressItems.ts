import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { getWalletId, WATCHLIST_WALLET_LIST_GROUP_ID } from 'src/shared/wallet/wallet-list';
import { useAddressBook } from 'src/ui/features/address-book';
import { usePreferences } from 'src/ui/features/preferences/usePreferences';
import { getFullWalletList } from 'src/ui/pages/WalletSelect/shared';
import { walletPort } from 'src/ui/shared/channels';
export type AddressItem = { name: string | null; groupId: string | null; address: string; groupType: 'recent' | 'wallet' | 'watchlist' | 'address-book' };
export function useReceiverAddressItems() {
  const { data: groups, isLoading } = useQuery({ queryKey: ['wallet/uiGetWalletGroups'], queryFn: () => walletPort.request('uiGetWalletGroups'), useErrorBoundary: true, suspense: false });
  const { preferences } = usePreferences();
  const { entries } = useAddressBook();
  const lists = useMemo(() => {
    const savedNamesMap: Record<string, string> = {};
    const walletItems: AddressItem[] = [], watchlistItems: AddressItem[] = [];
    const byId = new Map<string, { address: string; name: string | null; groupId: string }>();
    for (const group of groups ?? []) for (const wallet of group.walletContainer.wallets) {
      const address = normalizeAddress(wallet.address);
      byId.set(getWalletId({ address: wallet.address, groupId: group.id }), { address, name: wallet.name || null, groupId: group.id });
      if (wallet.name) savedNamesMap[address] = wallet.name;
    }
    if (groups) for (const group of getFullWalletList({ walletsOrder: preferences?.walletsOrder, walletGroups: groups })) {
      const watch = group.id === WATCHLIST_WALLET_LIST_GROUP_ID;
      for (const id of group.walletIds) {
        const item = byId.get(id);
        if (item) (watch ? watchlistItems : walletItems).push({ ...item, groupType: watch ? 'watchlist' : 'wallet' });
      }
    }
    entries.forEach((entry) => { if (entry.name) savedNamesMap[normalizeAddress(entry.address)] = entry.name; });
    return { savedNamesMap, walletItems, watchlistItems };
  }, [groups, preferences?.walletsOrder, entries]);
  const recentItems = useMemo(() => preferences?.recentAddresses.map((address) => ({ address, groupId: null, name: lists.savedNamesMap[address] || null, groupType: 'recent' as const })) ?? [], [preferences?.recentAddresses, lists.savedNamesMap]);
  const addressBookItems = useMemo(() => entries.map((entry) => ({ address: normalizeAddress(entry.address), groupId: null, name: entry.name || null, groupType: 'address-book' as const })), [entries]);
  return { ...lists, recentItems, addressBookItems, isLoading };
}
