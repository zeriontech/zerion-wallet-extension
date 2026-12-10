import { Store } from 'src/shared/store/store';
import type { WalletGroup } from 'src/shared/types/WalletGroup';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { isReadonlyContainer } from 'src/shared/types/validators';
class MetaAppState extends Store<{ hasTestWallet: boolean }> { updateState(state: Partial<{ hasTestWallet: boolean }>) { this.setState((current) => ({ ...current, ...state })); } }
export const metaAppState = new MetaAppState({ hasTestWallet: false }); let checks = 0;
export function checkForTestAddress(groups: WalletGroup[] | null) { const address = process.env.TEST_WALLET_ADDRESS; if (checks++ > 2 || !address) return; if (groups?.some((group) => !isReadonlyContainer(group.walletContainer) && group.walletContainer.wallets.some((wallet) => normalizeAddress(wallet.address) === normalizeAddress(address)))) metaAppState.updateState({ hasTestWallet: true }); }
