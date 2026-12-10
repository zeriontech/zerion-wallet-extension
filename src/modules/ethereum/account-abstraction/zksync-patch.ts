import { ethers } from 'ethers';
import type { Provider } from 'zksync-ethers';
import { EIP712Signer, types, utils } from 'zksync-ethers';
import type { IncomingTransaction } from '../types/IncomingTransaction';
let patched = false;
function patch() {
  if (patched) return; patched = true;
  EIP712Signer.getSignInput = (tx: types.TransactionRequest) => { const max = tx.maxFeePerGas || tx.gasPrice || 0n; return { txType: tx.type || utils.EIP712_TX_TYPE, from: tx.from, to: tx.to, gasLimit: tx.gasLimit || 0n, gasPerPubdataByteLimit: tx.customData?.gasPerPubdata || utils.DEFAULT_GAS_PER_PUBDATA_LIMIT, maxFeePerGas: max, maxPriorityFeePerGas: tx.maxPriorityFeePerGas ?? max, paymaster: tx.customData?.paymasterParams?.paymaster || ethers.ZeroAddress, nonce: tx.nonce || 0, value: tx.value || 0n, data: tx.data || '0x', factoryDeps: tx.customData?.factoryDeps?.map(utils.hashBytecode) || [], paymasterInput: tx.customData?.paymasterParams?.paymasterInput || '0x' }; };
}
export function parseEip712Patched(rawTx: string) { patch(); const transaction = utils.parseEip712(rawTx); delete transaction.hash; if (Number(transaction.maxPriorityFeePerGas) === 0) transaction.maxPriorityFeePerGas = '0'; return { ...transaction, hash: utils.eip712TxHash(transaction) }; }
export const checkEip712Tx = (serialized: string) => ethers.getBytes(serialized)[0] === utils.EIP712_TX_TYPE;
export const isEip712Transaction = <T extends IncomingTransaction>(tx: T) => tx.type === utils.EIP712_TX_TYPE;
export async function broadcastTransactionPatched(provider: Provider, signedTx: string) { const [blockNumber, hash] = await Promise.all([provider.getBlockNumber(), provider._perform({ method: 'broadcastTransaction', signedTransaction: signedTx }), provider.getNetwork()]); const tx = types.Transaction.from(parseEip712Patched(signedTx)); if (tx.hash !== hash) throw new Error('The returned hash did not match!'); return provider._wrapTransactionResponse(tx).replaceableTransaction(blockNumber); }
