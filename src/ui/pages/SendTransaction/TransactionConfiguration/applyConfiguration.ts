import { produce } from 'immer';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import { assignGasPrice } from 'src/modules/ethereum/transactions/gasPrices/assignGasPrice';
import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import type { CustomConfiguration } from 'src/shared/types/TransactionConfiguration';
import { valueToHex } from 'src/shared/units/valueToHex';

export const DEFAULT_CONFIGURATION: CustomConfiguration = {
  slippage: null,
  nonce: null,
  networkFee: {
    speed: 'fast',
    custom1559GasPrice: null,
    customClassicGasPrice: null,
    gasLimit: null,
  },
};

export function applyConfiguration<T extends IncomingTransaction>(
  transaction: T,
  configuration: CustomConfiguration,
  prices?: ChainGasPrice | null,
) {
  return produce(transaction, (draft) => {
    if (configuration.nonce != null) draft.nonce = parseInt(configuration.nonce);
    const fee = configuration.networkFee;
    if (fee.speed !== 'custom') {
      if (prices) assignGasPrice(draft, prices[fee.speed]);
      return;
    }
    if (fee.gasLimit) {
      draft.gas = valueToHex(fee.gasLimit);
      draft.gasLimit = valueToHex(fee.gasLimit);
    }
    if (fee.custom1559GasPrice || fee.customClassicGasPrice) {
      assignGasPrice(draft, {
        eip1559: fee.custom1559GasPrice,
        classic: fee.customClassicGasPrice,
        optimistic: null,
      });
    } else if (prices) assignGasPrice(draft, prices.fast);
    else throw new Error('Either chain gas price or custom gas price config should be defined');
  });
}
