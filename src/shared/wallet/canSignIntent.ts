import type { WalletGroup } from '../types/WalletGroup';
import { isHardwareContainer, isMnemonicContainer, isPrivateKeyContainer } from '../types/validators';
import type { BlockchainType } from './classifiers';
export const LEDGER_INTENT_ECOSYSTEMS: Record<BlockchainType, boolean> = { evm: true, solana: true };
export function canSignIntent({ walletGroups, from, ecosystem }: { walletGroups: WalletGroup[] | null | undefined; from: string; ecosystem: BlockchainType }) {
  const containers = (walletGroups || []).map(({ walletContainer }) => walletContainer).filter(({ wallets }) => wallets.some(({ address }) => address.toLowerCase() === from.toLowerCase()));
  if (containers.some((item) => isMnemonicContainer(item) || isPrivateKeyContainer(item))) return true;
  return containers.some(isHardwareContainer) && LEDGER_INTENT_ECOSYSTEMS[ecosystem];
}
