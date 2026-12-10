import type { BareWallet } from 'src/shared/types/BareWallet';
import { truncateAddress } from './truncateAddress';

export function emojify(value: string) { return /\b(hacked|leaked|lost)\b/i.test(value) ? `${value} 😱` : value; }
export function getWalletDisplayName(wallet: Pick<BareWallet, 'address' | 'name'>, options: { padding?: number; maxCharacters?: number } = {}) {
  if (typeof wallet.address !== 'string') throw new Error(`Address is missing from Wallet object: ${JSON.stringify(wallet)}`);
  const value = emojify(wallet.name ?? truncateAddress(wallet.address, options.padding ?? 4));
  return options.maxCharacters && value.length > options.maxCharacters
    ? truncateAddress(value, Math.floor((options.maxCharacters - 1) / 2)) : value;
}
