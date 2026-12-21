import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { TransactionEVM, TransactionMultichainBackend } from 'src/shared/types/Quote';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import { valueToHex } from 'src/shared/units/valueToHex';

const toHex = (value: number | string | null | undefined): string | null => {
  if (value == null || value === '') {
    return null;
  }
  return valueToHex(value);
};

/**
 * `assignGasPrice` drops `type` and lets the fee fields imply it; the backend
 * shape needs it spelled out
 */
function impliedType(tx: IncomingTransaction) {
  return tx.maxFeePerGas != null || tx.maxPriorityFeePerGas != null ? '0x2' : '0x0';
}

/**
 * Adapt the local prep path's client `IncomingTransaction` to the backend
 * `TransactionEVM` field names (`gasLimit`→`gas`, `maxFeePerGas`→`maxFee`,
 * `maxPriorityFeePerGas`→`maxPriorityFee`), so the local path is
 * indistinguishable from the backend path downstream. Numbers are hex-encoded
 * to match the backend's string-hex convention.
 */
export function toBackendEvm(tx: IncomingTransaction): TransactionEVM {
  return {
    type: tx.type != null ? valueToHex(tx.type) : impliedType(tx),
    from: tx.from ?? '',
    to: tx.to ?? '',
    nonce: tx.nonce != null ? valueToHex(tx.nonce) : '0x0',
    chainId: tx.chainId != null ? valueToHex(tx.chainId) : '0x0',
    gas: toHex(tx.gasLimit ?? tx.gas) ?? '0x0',
    gasPrice: toHex(tx.gasPrice),
    maxFee: toHex(tx.maxFeePerGas),
    maxPriorityFee: toHex(tx.maxPriorityFeePerGas),
    value: toHex(tx.value) ?? '0x0',
    data: typeof tx.data === 'string' ? tx.data : '0x',
    customData: null,
  };
}

export function toBackendTransaction(tx: MultichainTransaction): TransactionMultichainBackend {
  if (tx.evm) {
    return { evm: toBackendEvm(tx.evm), solana: null };
  }
  return { evm: null, solana: tx.solana ?? null };
}
