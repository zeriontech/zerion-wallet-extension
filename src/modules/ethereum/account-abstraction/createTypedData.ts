import type { BytesLike } from 'ethers';
import type { types } from 'zksync-ethers';
import { EIP712Signer, utils } from 'zksync-ethers';
import { invariant } from '../../../shared/invariant';
import { normalizeChainId } from '../../../shared/normalizeChainId';
const serial = (value: bigint | number | string) => typeof value === 'bigint' ? String(value) : value;
export function createTypedData(transaction: types.TransactionRequest) {
  invariant(transaction.customData, 'createTypedData expects a transaction with paymaster data'); invariant(transaction.chainId, 'ChainId missing from TransactionRequest');
  const input = EIP712Signer.getSignInput(transaction);
  return { types: { Transaction: utils.EIP712_TYPES.Transaction, EIP712Domain: [{ name: 'name', type: 'string' }, { name: 'version', type: 'string' }, { name: 'chainId', type: 'uint256' }] }, domain: { name: 'zkSync', version: '2', chainId: String(parseInt(normalizeChainId(transaction.chainId))) }, primaryType: 'Transaction', message: { ...input, gasLimit: serial(input.gasLimit), gasPerPubdataByteLimit: serial(input.gasPerPubdataByteLimit), maxFeePerGas: serial(input.maxFeePerGas), maxPriorityFeePerGas: serial(input.maxPriorityFeePerGas), value: serial(input.value), paymasterInput: input.paymasterInput as BytesLike } };
}
export function serializePaymasterTx({ transaction, signature }: { transaction: types.TransactionLike; signature: string }) { invariant(transaction.customData, 'This method is intended for "paymaster" transactions (customData is expected)'); return utils.serializeEip712({ ...transaction, customData: { ...transaction.customData, customSignature: signature } }); }
