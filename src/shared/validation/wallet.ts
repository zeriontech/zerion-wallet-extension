import { ethers } from 'ethers';
import { isValidMnemonic as validateMnemonic } from '@ethersproject/hdnode';
export const isValidMnemonic = validateMnemonic;
export function isValidPrivateKey(rawInput: string) { const value = rawInput.trim(); const key = value.startsWith('0x') ? value : `0x${value}`; return ethers.isHexString(key, 32) || /^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(value); }
