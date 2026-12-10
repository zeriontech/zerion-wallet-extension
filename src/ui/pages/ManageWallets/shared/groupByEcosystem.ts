import type { WalletGroup } from 'src/shared/types/WalletGroup';
import { getAddressType } from 'src/shared/wallet/classifiers';

export function groupByEcosystem(wallets: WalletGroup['walletContainer']['wallets']) {
  type Wallet = (typeof wallets)[number];
  return wallets.reduce<Record<string, Wallet[]>>((groups, wallet) => {
    (groups[getAddressType(wallet.address)] ??= []).push(wallet);
    return groups;
  }, {}) as Record<ReturnType<typeof getAddressType>, typeof wallets>;
}
