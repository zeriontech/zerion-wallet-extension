import type { Provider } from 'ethers';
import { FeeData, Transaction, Wallet } from 'ethers';
import type { IncomingTransactionAA } from '../types/IncomingTransaction';
import { prepareTransaction } from './prepareTransaction';

/** Any key works: the signer only has to match `from`, it never holds funds */
const PRIVATE_KEY = `0x${'11'.repeat(32)}`;

export const OFFLINE_SIGNER_ADDRESS = new Wallet(PRIVATE_KEY).address;

/**
 * What the stub node answers to `getFeeData`. The values are far from any fee a
 * test puts on a transaction, so a signed fee tells whether it came from the
 * transaction or was filled in by the node.
 */
export const NODE_FEES = {
  eip1559: { gasPrice: 1000n, maxFeePerGas: 3000n, maxPriorityFeePerGas: 2n },
  classic: { gasPrice: 1000n, maxFeePerGas: null, maxPriorityFeePerGas: null },
} as const;

export type NodeKind = keyof typeof NODE_FEES;

/**
 * Signs {transaction} the way `Wallet.sendTransaction` does for a transaction
 * from our own UI: `prepareTransaction`, then ethers' `populateTransaction` and
 * `signTransaction` (`signer.sendTransaction` minus the broadcast), against an
 * offline node whose `getFeeData` answers {NODE_FEES}. Returns the signed
 * transaction parsed back, i.e. exactly what would be broadcast.
 */
export async function signOffline(
  transaction: IncomingTransactionAA,
  { node = 'eip1559' }: { node?: NodeKind } = {},
): Promise<Transaction> {
  const prepared = prepareTransaction(transaction);
  const { gasPrice, maxFeePerGas, maxPriorityFeePerGas } = NODE_FEES[node];
  const provider = {
    getNetwork: async () => ({ chainId: BigInt(prepared.chainId ?? 0) }),
    getFeeData: async () => new FeeData(gasPrice, maxFeePerGas, maxPriorityFeePerGas),
  } as unknown as Provider;
  const signer = new Wallet(PRIVATE_KEY, provider);
  const populated = await signer.populateTransaction({
    ...prepared,
    type: prepared.type ?? undefined, // same as Wallet.sendTransaction
  });
  delete populated.from;
  const signed = await signer.signTransaction(Transaction.from(populated));
  return Transaction.from(signed);
}
