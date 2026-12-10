import { useEffect, useMemo } from 'react';
import BigNumber from 'bignumber.js';
import type { Chain } from 'src/modules/networks/Chain';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import type { NetworkFeeConfiguration } from 'src/shared/types/TransactionConfiguration';
import { getGas } from 'src/modules/ethereum/transactions/getGas';

export function useTransactionFee({ transaction, networkFeeConfiguration, chainGasPrices, onFeeValueCommonReady }: {
  address: string;
  transaction: IncomingTransaction;
  chain: Chain;
  onFeeValueCommonReady: null | ((value: string) => void);
  networkFeeConfiguration: NetworkFeeConfiguration | null;
  expectedGas?: number | null;
  preserveTransactionMaxFee?: boolean;
  keepPreviousData?: boolean;
  chainGasPrices: ChainGasPrice | null;
}) {
  const result = useMemo(() => {
    const gas = new BigNumber(String(networkFeeConfiguration?.gasLimit ?? getGas(transaction) ?? 0));
    const speed = networkFeeConfiguration?.speed === 'average' ? 'average' : 'fast';
    const preset = chainGasPrices?.[speed];
    const price = networkFeeConfiguration?.speed === 'custom'
      ? networkFeeConfiguration.custom1559GasPrice?.maxFee ?? networkFeeConfiguration.customClassicGasPrice
      : preset?.eip1559?.maxFee ?? preset?.classic;
    const fee = price == null ? null : gas.times(price);
    return fee;
  }, [chainGasPrices, networkFeeConfiguration, transaction]);
  useEffect(() => {
    if (result) onFeeValueCommonReady?.(result.toString());
  }, [onFeeValueCommonReady, result]);
  return {
    time: undefined as string | undefined,
    feeEstimation: null,
    feeEstimationQuery: { isLoading: false, isFetching: false, isPreviousData: false, isSuccess: result !== null },
    costs: result ? { relevantFeeValueCommon: result, relevantFeeValueFiat: null, feeValueCommon: result, feeValueFiat: null, maxFeeValueCommon: result, maxFeeValueFiat: null, totalValueExceedsBalance: false } : null,
    costsQuery: { isLoading: false },
    nativeAsset: null,
  };
}

export type TransactionFee = ReturnType<typeof useTransactionFee>;
