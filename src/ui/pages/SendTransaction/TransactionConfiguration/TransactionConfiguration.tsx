import React from 'react';
import type { Chain } from 'src/modules/networks/Chain';
import type { CustomConfiguration } from 'src/shared/types/TransactionConfiguration';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { NetworkFeeType } from 'src/modules/zerion-api/types/NetworkFeeType';
import type { ActionFee } from 'src/modules/zerion-api/requests/wallet-get-actions';

export function NetworkFeeLineInfo({ label = 'Network Fee', networkFee }: { label?: React.ReactNode; networkFee: NetworkFeeType }) {
  if (!networkFee.amount) return null;
  return <div><span>{label}</span><span>{networkFee.amount.quantity}</span></div>;
}

export function AddressActionNetworkFee({ label = 'Network Fee', fee, isLoading }: { label?: React.ReactNode; fee: ActionFee; isLoading: boolean }) {
  return <div><span>{label}</span><span>{isLoading ? 'Loading' : fee.free ? 'Free' : fee.amount.value ?? fee.amount.quantity}</span></div>;
}

export function TransactionConfiguration({ configuration, paymasterEligible, paymasterWaiting, networkFee }: {
  transaction: IncomingTransaction;
  from: string;
  chain: Chain;
  onFeeValueCommonReady: null | ((value: string) => void);
  onFeeValueFiatReady?: (value: number | null) => void;
  configuration: CustomConfiguration;
  onConfigurationChange: null | ((value: CustomConfiguration) => void);
  paymasterEligible: boolean;
  paymasterPossible: boolean;
  paymasterWaiting: boolean;
  keepPreviousData?: boolean;
  interactiveNetworkFee: boolean;
  networkFee?: NetworkFeeType | null;
  expectedGas?: number | null;
}) {
  if (paymasterWaiting) return <div>Loading</div>;
  if (paymasterEligible) return <div>Network Fee: Free</div>;
  return networkFee ? <NetworkFeeLineInfo networkFee={networkFee} /> : <div>Network Fee: {configuration.networkFee.speed}</div>;
}
