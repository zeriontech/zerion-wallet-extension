import { normalizeAddress } from '../../../shared/normalizeAddress';
import { normalizeChainId } from '../../../shared/normalizeChainId';
import type { ChainId } from './ChainId';
import type { StoredTransactions } from './types';
export function getLatestLocallyKnownNonce({ state, address, chainId }: { state: StoredTransactions; address: string; chainId: ChainId }) { return Math.max(...state.filter((item) => item.hash && normalizeAddress(item.transaction.from) === normalizeAddress(address) && normalizeChainId(item.transaction.chainId) === chainId).map((item) => Number(item.transaction!.nonce))); }
