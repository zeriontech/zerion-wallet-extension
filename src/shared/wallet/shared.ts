import { invariant } from '../invariant';
import { getAddressType, type BlockchainType } from './classifiers';
export function assertKnownEcosystems(values: string[]): asserts values is BlockchainType[] { invariant(values.every((value) => value === 'evm' || value === 'solana'), `Invalid ecosystem values: ${values}`); }
export const isMatchForEcosystem = (address: string, ecosystem: BlockchainType) => { try { return getAddressType(address) === ecosystem; } catch { return false; } };
