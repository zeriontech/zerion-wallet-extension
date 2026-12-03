import BigNumber from 'bignumber.js';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import { normalizeNumberValue } from 'src/shared/units/convert';
import { valueToHex } from 'src/shared/units/valueToHex';
import type { NetworkFeeSpeed } from 'src/shared/types/TransactionConfiguration';

/**
 * Keep a dapp's own higher max fee. Zerion's preset still supplies the tip;
 * a Custom fee is used exactly as the user entered it (iOS WLT-2744).
 *
 * `tx` usually comes from `applyConfiguration`, which returns an immer-frozen
 * object: mutating it throws "Cannot assign to read only property", so raise
 * the field by returning a copy instead.
 */
export function applyDappMaxFee<T extends IncomingTransaction>(
  tx: T,
  dappMaxFee: IncomingTransaction['maxFeePerGas'],
  speed: NetworkFeeSpeed,
): T {
  if (speed === 'custom' || dappMaxFee == null || tx.maxFeePerGas == null) {
    return tx;
  }
  const dappMax = new BigNumber(normalizeNumberValue(dappMaxFee));
  const zerionMax = new BigNumber(normalizeNumberValue(tx.maxFeePerGas));
  if (!dappMax.gt(zerionMax)) {
    return tx;
  }
  return { ...tx, maxFeePerGas: valueToHex(dappMax.toFixed()) };
}
