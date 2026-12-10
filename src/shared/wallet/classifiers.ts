import { isEthereumAddress } from '../isEthereumAddress';
export const BLOCKCHAIN_TYPES = ['evm', 'solana'] as const;
export type BlockchainType = typeof BLOCKCHAIN_TYPES[number];
export function getAddressType(address: string): BlockchainType { if (isEthereumAddress(address)) return 'evm'; if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) return 'solana'; throw new Error('Unsupported address'); }
