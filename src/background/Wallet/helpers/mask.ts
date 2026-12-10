import { produce } from 'immer';
import type { BareWallet } from '../model/BareWallet';
import type { ExternallyOwnedAccount } from '../model/AccountContainer';
import type { WalletGroup } from '../model/types';

export function maskWallet<T extends ExternallyOwnedAccount | BareWallet>(wallet: T): T {
  return produce(wallet, (copy) => {
    if ('privateKey' in copy) {
      copy.privateKey = '<privateKey>';
      if (copy.mnemonic) copy.mnemonic.phrase = '<phrase>';
    }
  });
}
export function maskWalletGroup(group: WalletGroup) {
  return produce(group, (copy) => {
    copy.walletContainer.wallets = copy.walletContainer.wallets.map(maskWallet);
  });
}
export function maskWalletGroups(groups: WalletGroup[]) { return groups.map(maskWalletGroup); }
