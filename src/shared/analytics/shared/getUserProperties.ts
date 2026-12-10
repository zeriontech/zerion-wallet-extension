export async function getUserProperties(account: { getCurrentWallet(): { uiGetWalletGroups(value: unknown): Promise<{ walletContainer: { wallets: { address: string }[]; provider?: unknown } }[]> } }) {
  const groups = await account.getCurrentWallet().uiGetWalletGroups({});
  const readonly = groups.filter((group) => 'provider' in group.walletContainer && group.walletContainer.provider == null);
  const owned = groups.filter((group) => !readonly.includes(group));
  const watchedAddresses = readonly.flatMap((group) => group.walletContainer.wallets.map(({ address }) => address));
  const ownedAddresses = owned.flatMap((group) => group.walletContainer.wallets.map(({ address }) => address));
  const isEvm = (address: string) => /^0x[0-9a-f]{40}$/i.test(address);
  const isSolana = (address: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
  return {
    num_favourite_tokens: 0,
    num_wallets: watchedAddresses.length + ownedAddresses.length,
    num_watch_list_wallets: watchedAddresses.length,
    num_watch_list_wallets_with_provider: 0,
    num_my_wallets: ownedAddresses.length,
    num_my_wallets_with_provider: ownedAddresses.length,
    num_wallets_with_provider: ownedAddresses.length,
    num_zerion_wallets: ownedAddresses.length,
    num_connected_wallets: 0,
    num_wallet_groups: groups.length,
    num_solana_wallets: ownedAddresses.filter(isSolana).length,
    num_evm_wallets: ownedAddresses.filter(isEvm).length,
    num_watchlist_solana_wallets: watchedAddresses.filter(isSolana).length,
    num_watchlist_evm_wallets: watchedAddresses.filter(isEvm).length,
    currency: 'usd',
    language: 'en',
    wallet_providers: Array.from(new Set(owned.map((group) => String(group.walletContainer.provider || 'Zerion Wallet')))),
  };
}
