import { INTERNAL_ORIGIN } from 'src/background/constants';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { TransactionContextParams } from 'src/shared/types/SignatureContextParams';
import type { IncomingTransactionAA } from '../types/IncomingTransaction';

/**
 * Whether paymaster data on a transaction can only have come from Zerion: the
 * transaction was started in the wallet's own UI, or the wallet itself attached
 * Zerion's sponsorship to a transaction a site asked for.
 */
export function isZerionOriginatedTx({
  initiator,
  sponsoredByZerion,
}: Pick<TransactionContextParams, 'initiator' | 'sponsoredByZerion'>) {
  return initiator === INTERNAL_ORIGIN || sponsoredByZerion === true;
}

/**
 * Decides between a regular transaction and the EIP-712 paymaster form.
 *
 * Paymaster data can make the signature authorize more than the transaction
 * shown to the user, so it is only signed when Zerion added it and the network
 * is one Zerion sponsors. Anything else throws: signing the regular form
 * instead would silently change what was requested.
 */
export function shouldSignAsPaymasterTx({
  transaction,
  network,
  isZerionOriginated,
}: {
  transaction: Pick<IncomingTransactionAA, 'customData'>;
  network: NetworkInfo;
  isZerionOriginated: boolean;
}): boolean {
  if (!transaction.customData?.paymasterParams) {
    return false;
  }
  if (!isZerionOriginated) {
    throw new Error('Paymaster parameters are not accepted from external sites');
  }
  if (!network.flags.supportsSponsoredTransactions) {
    throw new Error(`Paymaster transactions are not supported on ${network.id}`);
  }
  return true;
}
