import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { NetworkFeeConfiguration } from 'src/shared/types/TransactionConfiguration';

export function InsufficientFundsWarning(_props: {
  address: string;
  transaction: IncomingTransaction;
  network: NetworkInfo;
  networkFeeConfiguration: NetworkFeeConfiguration;
}) {
  return null;
}
