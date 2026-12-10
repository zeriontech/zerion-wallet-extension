import { ethers } from 'ethers';
import { isEthereumAddress } from '../../shared/isEthereumAddress';
export const toChecksumAddress = (address: string) => isEthereumAddress(address) ? ethers.getAddress(address) : address;
export function hasChecksumError(address: string) { try { toChecksumAddress(address); return false; } catch { return true; } }
