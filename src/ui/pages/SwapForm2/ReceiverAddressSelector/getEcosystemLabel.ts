import type { BlockchainType } from 'src/shared/wallet/classifiers';
export const getEcosystemLabel = (ecosystem: BlockchainType): string => ecosystem === 'evm' ? 'Ethereum' : 'Solana';
