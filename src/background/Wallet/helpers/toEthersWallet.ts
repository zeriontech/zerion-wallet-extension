import { ethers } from 'ethers';
import type { BareWallet } from '../model/BareWallet';

export function toEthersWallet(wallet: BareWallet): ethers.Wallet {
  return new ethers.Wallet(wallet.privateKey);
}
