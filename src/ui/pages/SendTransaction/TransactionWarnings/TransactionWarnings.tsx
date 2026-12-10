import React from 'react';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { AnyAddressAction } from 'src/modules/ethereum/transactions/addressAction';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { NetworkFeeConfiguration } from 'src/shared/types/TransactionConfiguration';
import { InsufficientFundsWarning } from './InsufficientFundsWarning';
import { TransactionWarning } from './TransactionWarning';

export function TransactionWarnings({ address, transaction, addressAction, network, networkFeeConfiguration, paymasterEligible }: {
  address: string;
  transaction: IncomingTransaction;
  addressAction: AnyAddressAction | null;
  network: NetworkInfo;
  networkFeeConfiguration: NetworkFeeConfiguration;
  paymasterEligible: boolean;
}) {
  return <>
    {addressAction?.status === 'failed' ? <TransactionWarning title="Transaction may fail" message="This transaction can not be broadcasted or it may fail during execution. Proceed with caution." /> : null}
    {paymasterEligible ? null : <InsufficientFundsWarning address={address} transaction={transaction} network={network} networkFeeConfiguration={networkFeeConfiguration} />}
  </>;
}
