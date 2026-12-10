import React, { forwardRef } from 'react';
import type { Chain } from 'src/modules/networks/Chain';
import type { IncomingTransactionWithFrom } from 'src/modules/ethereum/types/IncomingTransaction';
import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import type { NetworkFeeConfiguration } from 'src/shared/types/TransactionConfiguration';
import { gweiToWei } from 'src/shared/units/formatGasPrice';

export function formDataToGasConfiguration(form: FormData): NetworkFeeConfiguration {
  const gasLimit = String(form.get('gasLimit') ?? '');
  if (form.has('baseFee')) return { speed: 'custom', custom1559GasPrice: null, customClassicGasPrice: gweiToWei(String(form.get('baseFee') ?? '')), gasLimit };
  return { speed: 'custom', customClassicGasPrice: null, custom1559GasPrice: { priorityFee: gweiToWei(String(form.get('priorityFee') ?? '')), maxFee: gweiToWei(String(form.get('maxFee') ?? '')) }, gasLimit };
}

export const NetworkFeeDialog = forwardRef<HTMLDialogElement, {
  value: NetworkFeeConfiguration;
  onSubmit: (value: NetworkFeeConfiguration) => void;
  onDismiss: () => void;
  chain: Chain;
  chainGasPrices: ChainGasPrice | null;
  transaction: IncomingTransactionWithFrom;
  customViewOnly?: boolean;
  expectedGas?: number | null;
}>(function NetworkFeeDialog({ value, onSubmit, onDismiss }, ref) {
  return <dialog ref={ref}><button type="button" onClick={() => onSubmit(value)}>Save</button><button type="button" onClick={onDismiss}>Cancel</button></dialog>;
});
