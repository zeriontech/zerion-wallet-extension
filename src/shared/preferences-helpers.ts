import { WalletNameFlag } from './types/WalletNameFlag';
export function getWalletNameFlagsByOrigin(preferences: { walletNameFlags: Record<string, WalletNameFlag[] | undefined> }, origin: string) { return preferences.walletNameFlags[origin] || 'no-value'; }
export function isMetamaskModeOn(value: WalletNameFlag[] | 'no-value') { return value === 'no-value' || value.includes(WalletNameFlag.isMetaMask); }
