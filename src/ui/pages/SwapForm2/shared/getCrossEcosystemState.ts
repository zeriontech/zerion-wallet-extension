import { Networks } from 'src/modules/networks/Networks';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { isEthereumAddress } from 'src/shared/isEthereumAddress';
import { isSolanaAddress } from 'src/modules/solana/shared';
import type { BlockchainType } from 'src/shared/wallet/classifiers';

const networkKind = (network: NetworkInfo | null | undefined): BlockchainType | null => {
  try { return network ? Networks.getEcosystem(network) : null; } catch { return null; }
};
const addressKind = (address: string | null | undefined): BlockchainType | null =>
  address ? (isEthereumAddress(address) ? 'evm' : isSolanaAddress(address) ? 'solana' : null) : null;

export interface CrossEcosystemState {
  isCrossEcosystem: boolean;
  receiverEcosystemMismatch: boolean;
  outputEcosystem: BlockchainType | null;
}

export function getCrossEcosystemState({ inputNetwork, outputNetwork, to }: {
  inputNetwork: NetworkInfo | null | undefined;
  outputNetwork: NetworkInfo | null | undefined;
  to: string | null | undefined;
}): CrossEcosystemState {
  const input = networkKind(inputNetwork);
  const outputEcosystem = networkKind(outputNetwork);
  const isCrossEcosystem = input != null && outputEcosystem != null && input !== outputEcosystem;
  const receiver = addressKind(to);
  return {
    isCrossEcosystem,
    outputEcosystem,
    receiverEcosystemMismatch: Boolean(isCrossEcosystem && receiver && receiver !== outputEcosystem),
  };
}

export function isReceiverReadyForQuote({ isCrossEcosystem, outputEcosystem, to }: {
  isCrossEcosystem: boolean;
  outputEcosystem: BlockchainType | null;
  to: string | null | undefined;
}): boolean {
  return !isCrossEcosystem || Boolean(to && addressKind(to) === outputEcosystem);
}
