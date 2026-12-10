import { walletPort } from '../channels';
import type { WalletGroup } from 'src/shared/types/WalletGroup';
export function getWalletGroupByAddress(address: string) { return walletPort.request<string, { address: string }, WalletGroup | null>('getWalletGroupByAddress', { address }); }
