import type { LocalAddressAction } from 'src/modules/ethereum/transactions/addressAction';
import { isSameTxHash, type RowTransaction } from './mergePendingEntries';

export type TransactionIdentity = {
  chainId: string;
  hash: string;
  sender: string;
  nonce: number;
};

export function lookupTransactionIdentity(
  action: Pick<LocalAddressAction, 'rawTransaction'>,
): TransactionIdentity | null {
  const transaction = action.rawTransaction;
  if (
    !transaction?.hash ||
    !transaction.from ||
    !Number.isInteger(transaction.nonce) ||
    transaction.nonce < 0
  ) {
    return null;
  }
  return {
    chainId: transaction.chain,
    hash: transaction.hash,
    sender: transaction.from,
    nonce: transaction.nonce,
  };
}

function enrich<T extends RowTransaction | null>(
  transaction: T,
  identity: TransactionIdentity,
): T {
  if (
    transaction?.chain.id === identity.chainId &&
    isSameTxHash(transaction.hash, identity.hash)
  ) {
    return { ...transaction, sender: identity.sender, nonce: identity.nonce };
  }
  return transaction;
}

export function withTransactionIdentity<T extends LocalAddressAction>(action: T): T {
  const identity = lookupTransactionIdentity(action);
  if (!identity) return action;
  return {
    ...action,
    transaction: enrich(action.transaction, identity),
    acts: action.acts?.map((act) => ({
      ...act,
      transaction: enrich(act.transaction, identity),
    })) ?? null,
  };
}
