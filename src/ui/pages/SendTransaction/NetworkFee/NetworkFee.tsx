import React from 'react';
import type { Chain } from 'src/modules/networks/Chain';
import type { IncomingTransactionWithFrom } from 'src/modules/ethereum/types/IncomingTransaction';
import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import type { NetworkFeeConfiguration } from 'src/shared/types/TransactionConfiguration';
import type { TransactionFee } from '../TransactionConfiguration/useTransactionFee';
import { getNetworkFeeDisplayValue } from './getNetworkFeeDisplayValue';

export function NetworkFee({ transactionFee, networkFeeConfiguration, customViewOnly = false, label = 'Network Fee', renderDisplayValue, displayValueEnd }: {
  transaction: IncomingTransactionWithFrom;
  transactionFee: TransactionFee;
  chain: Chain;
  networkFeeConfiguration: NetworkFeeConfiguration;
  chainGasPrices: ChainGasPrice | null;
  onChange: null | ((value: NetworkFeeConfiguration) => void);
  customViewOnly?: boolean;
  label?: React.ReactNode;
  renderDisplayValue?: (params: { hintTitle: string; displayValue: string }) => React.ReactNode;
  displayValueEnd?: React.ReactNode;
  expectedGas?: number | null;
  onFeeValueFiatReady?: (value: number | null) => void;
}) {
  const fee = transactionFee.costs?.relevantFeeValueCommon?.toString();
  const value = getNetworkFeeDisplayValue({ speed: networkFeeConfiguration.speed, time: transactionFee.time, feeValueFormatted: fee, feeValuePrefix: transactionFee.costs?.totalValueExceedsBalance ? 'Up to ' : '', customViewOnly });
  return <div><span>{label}</span>{value ? renderDisplayValue?.({ hintTitle: '', displayValue: value }) ?? <span>{value}</span> : null}{displayValueEnd}</div>;
}
