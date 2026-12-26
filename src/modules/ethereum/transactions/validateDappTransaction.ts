import { InvalidParams } from 'src/shared/errors/errors';
import { isObj } from 'src/shared/isObj';

/** Fields that carry ZKsync EIP-712 metadata. Only the wallet itself may set them. */
const WALLET_ONLY_FIELDS = ['customData', 'paymasterParams'] as const;

/**
 * Checks a transaction received from a site before anything is shown or
 * simulated, so that the approval window, the simulation and the signer all
 * work with the same transaction.
 */
export function validateDappTransaction(transaction: unknown) {
  if (!isObj(transaction)) {
    return;
  }
  for (const field of WALLET_ONLY_FIELDS) {
    if (transaction[field] != null) {
      throw new InvalidParams(`Transaction field "${field}" is not supported`);
    }
  }
}
