import type { AddressParams } from 'src/defi-sdk.types';
import type { TransactionObject } from 'src/modules/ethereum/transactions/types';
import { normalizeAddress } from 'src/shared/normalizeAddress';

export function filterAddressTransactions(
  addressParams: AddressParams,
  transactions: TransactionObject[],
) {
  let allowed: string[] | null = null;
  let address: string | null = null;
  if ('addresses' in addressParams) allowed = addressParams.addresses;
  else address = normalizeAddress(addressParams.address);
  return transactions.filter((item) => {
    const sender = item.transaction?.from ?? item.publicKey;
    if (!sender) return false;
    const normalized = normalizeAddress(sender);
    return allowed ? allowed.includes(normalized) : normalized === address;
  });
}
