import { createChain } from 'src/modules/networks/Chain';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
import { walletPort } from '../channels';
export function requestChainForOrigin(tabOrigin: string, standard: BlockchainType) { return walletPort.request<string, { origin: string; standard: BlockchainType }, string>('requestChainForOrigin', { origin: tabOrigin, standard }).then(createChain); }
