import { InvalidParams } from 'src/shared/errors/errors';
import { isObj } from 'src/shared/isObj';
import { parseTransactionType } from './transactionType';

/** Fields that carry ZKsync EIP-712 metadata. Only the wallet itself may set them. */
const WALLET_ONLY_FIELDS = ['customData', 'paymasterParams'] as const;

/** Legacy, EIP-2930, EIP-1559 and EIP-7702 transactions */
const ALLOWED_TYPES = new Set([0, 1, 2, 4]);

function getDappTransactionType(value: unknown) {
  let type: number;
  try {
    type = parseTransactionType(value);
  } catch {
    throw new InvalidParams('Invalid transaction type');
  }
  if (!ALLOWED_TYPES.has(type)) {
    throw new InvalidParams(`Transaction type ${type} is not supported`);
  }
  return type;
}

/**
 * Checks a transaction received from a site before anything is shown or
 * simulated and returns it with a canonical `type`, so that the approval window, the simulation and the signer all
 * work with the same transaction.
 */
export function validateDappTransaction<T>(transaction: T): T {
  if (!isObj(transaction)) {
    return transaction;
  }
  for (const field of WALLET_ONLY_FIELDS) {
    if (transaction[field] != null) {
      throw new InvalidParams(`Transaction field "${field}" is not supported`);
    }
  }
  if (transaction.type == null) {
    return transaction;
  }
  return { ...transaction, type: getDappTransactionType(transaction.type) };
}
