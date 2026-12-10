export type WalletListGroup = { id: string; name: string; wallets: string[] };
export const DEFAULT_WALLET_LIST_GROUP_ID = 'default';
export const WATCHLIST_WALLET_LIST_GROUP_ID = 'watchlist';
export const DEFAULT_WALLET_LIST_GROUPS: WalletListGroup[] = [{ id: DEFAULT_WALLET_LIST_GROUP_ID, name: 'Wallets', wallets: [] }, { id: WATCHLIST_WALLET_LIST_GROUP_ID, name: 'Watchlist', wallets: [] }];
export function getWalletId({ address, groupId }: { address: string; groupId: string }) { return `${groupId}:${address.toLowerCase()}`; }
