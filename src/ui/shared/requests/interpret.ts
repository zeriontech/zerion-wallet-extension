import { valueToHex } from 'src/shared/units/valueToHex';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import type { BackendSourceParams } from 'src/modules/zerion-api/shared';
import type { InterpretResponse } from 'src/modules/zerion-api/requests/wallet-simulate-transaction';
import type { SignatureInterpretResponse } from 'src/modules/zerion-api/requests/wallet-simulate-signature';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import { invariant } from 'src/shared/invariant';
import type { TransactionEVM } from 'src/shared/types/Quote';
import type { TypedData } from '../../../modules/ethereum/message-signing/TypedData';
import { getGas } from '../../../modules/ethereum/transactions/getGas';
import { prepareTransaction } from '../../../modules/ethereum/transactions/prepareTransaction';

/**
 * Rule: the transaction that is simulated is the transaction that is signed.
 *
 * The EVM transaction is passed through `prepareTransaction`, the same function
 * the signer uses, so a field the signer ignores can never reach the simulator
 * and what the transaction does (`from`, `to`, `data`, `value`, `chainId`,
 * `type`, `accessList`, `authorizationList`, `customData`) is identical.
 *
 * Exceptions, and why they are safe:
 *
 * 1. `nonce`, the gas limit and the fee fields. The wallet sets their final
 *    values at signing time: the user can change the network fee after the
 *    simulation and the nonce is read again. They decide the cost and the
 *    order of a transaction, not its effect.
 * 2. Encoding. The API expects `gas`, `maxFee` and `maxPriorityFee` and hex
 *    numbers, and needs explicit defaults for a missing `type`, `value` and
 *    `data`. These are the values the signer would use, written differently.
 * 3. Sponsored transactions are simulated as the typed data that is signed
 *    (see `interpretTxBasedOnEligibility`), with paymaster parameters that are
 *    requested again for signing. Only Zerion sets these, never a site.
 *
 * Do not add a field here that `prepareTransaction` does not keep.
 */
export function interpretTransactions(
  {
    address,
    chain,
    transactions,
    origin,
    currency,
  }: {
    address: string;
    chain: string;
    transactions: MultichainTransaction[];
    origin: string;
    currency: string;
  },
  { source }: BackendSourceParams,
): Promise<InterpretResponse | null> {
  let normalizedEvmTx: TransactionEVM | undefined = undefined;
  const normalizedTxs = transactions.map((transaction) => {
    if (transaction.evm) {
      invariant(transaction.evm.nonce, 'EVM transaction nonce is required for simulation');
      invariant(transaction.evm.from, 'EVM transaction from is required for simulation');
      invariant(transaction.evm.to, 'EVM transaction to is required for simulation');
      const gas = getGas(transaction.evm);
      invariant(gas, 'EVM transaction gas is required for simulation');
      const signed = prepareTransaction(transaction.evm);
      normalizedEvmTx = {
        ...signed,
        from: transaction.evm.from,
        to: transaction.evm.to,
        gas: valueToHex(gas),
        gasPrice: transaction.evm.gasPrice != null ? valueToHex(transaction.evm.gasPrice) : null,
        chainId: valueToHex(transaction.evm.chainId),
        type:
          transaction.evm.type != null
            ? valueToHex(transaction.evm.type)
            : transaction.evm.maxFeePerGas || transaction.evm.maxPriorityFeePerGas
              ? '0x2'
              : '0x1',
        nonce: valueToHex(transaction.evm.nonce),
        maxFee:
          transaction.evm.maxFeePerGas != null ? valueToHex(transaction.evm.maxFeePerGas) : null,
        maxPriorityFee:
          transaction.evm.maxPriorityFeePerGas != null
            ? valueToHex(transaction.evm.maxPriorityFeePerGas)
            : null,
        value: transaction.evm.value != null ? valueToHex(transaction.evm.value) : '0x0',
        data: signed.data != null ? signed.data : '0x',
        customData: transaction.evm.customData || null,
      };
      return { evm: normalizedEvmTx };
    }
    return { solana: transaction.solana };
  });
  return ZerionAPI.walletSimulateTransactions(
    {
      address,
      chain,
      currency,
      domain: origin,
      transactions: normalizedTxs,
    },
    { source },
  );
}

export function interpretSignature(
  {
    address,
    chain,
    typedData,
    currency,
    origin,
  }: {
    address: string;
    chain: string;
    typedData: TypedData;
    currency: string;
    origin: string;
  },
  { source }: BackendSourceParams,
): Promise<SignatureInterpretResponse> {
  return ZerionAPI.walletSimulateSignature(
    {
      address,
      chain,
      currency,
      domain: origin,
      signature: { typedData },
    },
    { source },
  );
}
