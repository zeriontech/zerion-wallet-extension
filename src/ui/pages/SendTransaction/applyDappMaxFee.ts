import BigNumber from 'bignumber.js';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { NetworkFeeSpeed } from 'src/shared/types/TransactionConfiguration';
import { normalizeNumberValue } from 'src/shared/units/convert';
import { valueToHex } from 'src/shared/units/valueToHex';

export function applyDappMaxFee<T extends IncomingTransaction>(
  transaction: T,
  dappMaxFee: IncomingTransaction['maxFeePerGas'],
  speed: NetworkFeeSpeed,
): T {
  if (speed === 'custom' || dappMaxFee == null || transaction.maxFeePerGas == null)
    return transaction;
  const proposed = new BigNumber(normalizeNumberValue(dappMaxFee));
  const configured = new BigNumber(normalizeNumberValue(transaction.maxFeePerGas));
  return proposed.gt(configured)
    ? { ...transaction, maxFeePerGas: valueToHex(proposed.toFixed()) }
    : transaction;
}
