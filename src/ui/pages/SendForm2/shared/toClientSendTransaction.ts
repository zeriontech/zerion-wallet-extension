import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import type { TransactionMultichainBackend } from 'src/shared/types/Quote';
import { toMultichainTransaction } from 'src/shared/types/Quote';
import type { CustomConfiguration } from 'src/shared/types/TransactionConfiguration';
import { applyConfiguration } from 'src/ui/pages/SendTransaction/TransactionConfiguration/applyConfiguration';

/**
 * The client transaction the Send form simulates and signs. The prepared send
 * holds the backend `TransactionEVM`; convert it once to the client shape and
 * apply the selected network-fee override (preset or custom). EVM only —
 * applyConfiguration is a no-op shape for solana, which passes through
 * unchanged. The nonce is left to the sign mutation (it strips/overrides it
 * against the freshest state at sign time).
 */
export function toClientSendTransaction(
  backendTx: TransactionMultichainBackend | null | undefined,
  {
    hasNetworkFeeOverride,
    configuration,
    gasPrices,
  }: {
    hasNetworkFeeOverride: boolean;
    configuration: CustomConfiguration;
    gasPrices: ChainGasPrice | null;
  },
): MultichainTransaction | null {
  if (!backendTx || (!backendTx.evm && !backendTx.solana)) return null;
  const clientTx = toMultichainTransaction(backendTx);
  if (!clientTx.evm) {
    return clientTx;
  }
  // Only apply the network-fee configuration when the user has actually
  // overridden a fee field. With everything default, the backend tx already
  // carries the right gas, so applying would just re-derive it (and would
  // pin gas to a possibly-stale `gasPrices` snapshot).
  if (!hasNetworkFeeOverride) {
    return { evm: clientTx.evm };
  }
  const configured = applyConfiguration(clientTx.evm, configuration, gasPrices);
  return { evm: configured };
}
