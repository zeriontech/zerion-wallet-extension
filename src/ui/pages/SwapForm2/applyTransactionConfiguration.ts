import BigNumber from 'bignumber.js';
import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import type { Quote2, TransactionEVM } from 'src/shared/types/Quote';
import type { CustomConfiguration } from 'src/shared/types/TransactionConfiguration';
import { getEffectiveGasPrice } from 'src/ui/components/NetworkFeeDialog2/getEffectiveGasPrice';

type Fees = { gasPrice: BigNumber | null; maxFee: BigNumber | null; maxPriorityFee: BigNumber | null };
const number = (value: string | null | undefined) => {
  if (!value) return null;
  const parsed = new BigNumber(value);
  return parsed.isFinite() ? parsed : null;
};
const hex = (value: BigNumber) => `0x${value.integerValue(BigNumber.ROUND_FLOOR).toString(16)}`;

function configuredFees(config: CustomConfiguration, prices: ChainGasPrice): Fees | null {
  const fee = config.networkFee;
  if (fee.speed === 'custom') {
    if (fee.custom1559GasPrice) return { gasPrice: null, maxFee: new BigNumber(fee.custom1559GasPrice.maxFee), maxPriorityFee: new BigNumber(fee.custom1559GasPrice.priorityFee) };
    return fee.customClassicGasPrice == null ? null : { gasPrice: new BigNumber(fee.customClassicGasPrice), maxFee: null, maxPriorityFee: null };
  }
  const selected = prices[fee.speed];
  const modern = selected?.eip1559 ?? selected?.optimistic?.underlying.eip1559;
  if (modern) return { gasPrice: null, maxFee: new BigNumber(modern.maxFee), maxPriorityFee: new BigNumber(modern.priorityFee) };
  const classic = selected?.classic ?? selected?.optimistic?.underlying.classic;
  return classic == null ? null : { gasPrice: new BigNumber(classic), maxFee: null, maxPriorityFee: null };
}

function writeFees(transaction: TransactionEVM, fees: Fees, gasLimit?: string | null): TransactionEVM {
  const evm = { ...transaction };
  if (fees.gasPrice) Object.assign(evm, { gasPrice: hex(fees.gasPrice), maxFee: null, maxPriorityFee: null });
  else Object.assign(evm, { gasPrice: null, maxFee: fees.maxFee ? hex(fees.maxFee) : null, maxPriorityFee: fees.maxPriorityFee ? hex(fees.maxPriorityFee) : null });
  if (gasLimit) evm.gas = hex(new BigNumber(gasLimit));
  return evm;
}

const modern = (transaction: TransactionEVM) => transaction.maxFee != null || transaction.maxPriorityFee != null;
const scale = (value: string | null, ratio: number) => {
  const parsed = number(value);
  return !parsed || ratio === 1 || !Number.isFinite(ratio) || ratio <= 0 ? value : hex(parsed.times(ratio));
};

export function applyTransactionConfiguration(quote: Quote2, config: CustomConfiguration, gasPrices: ChainGasPrice | null): Quote2 {
  const swap = quote.transactionSwap;
  if (!gasPrices || !swap?.evm) return quote;
  const fees = configuredFees(config, gasPrices);
  if (!fees) return quote;
  const old = swap.evm;
  const baseFee = gasPrices.fast.eip1559?.baseFee ?? gasPrices.fast.optimistic?.underlying.eip1559?.baseFee;
  const effective = (item: Fees) => getEffectiveGasPrice({ gasPrice: item.gasPrice?.toNumber(), maxFee: item.maxFee?.toNumber(), maxPriorityFee: item.maxPriorityFee?.toNumber() }, baseFee);
  const before = effective({ gasPrice: number(old.gasPrice), maxFee: number(old.maxFee), maxPriorityFee: number(old.maxPriorityFee) });
  const after = effective(fees);
  const feeRatio = before && after && before > 0 && after > 0 ? after / before : 1;
  const oldGas = number(old.gas)?.toNumber();
  const customGas = config.networkFee.gasLimit ? Number(config.networkFee.gasLimit) : null;
  const gasRatio = customGas != null && oldGas && oldGas > 0 ? customGas / oldGas : 1;
  const nextSwap = writeFees(old, fees, config.networkFee.gasLimit);
  const result: Quote2 = { ...quote, transactionSwap: { ...swap, evm: nextSwap } };
  const approve = quote.transactionApprove;
  if (!approve?.evm) return result;
  let nextApprove: TransactionEVM;
  if ((fees.gasPrice != null && approve.evm.gasPrice != null && !modern(approve.evm)) || (fees.gasPrice == null && modern(approve.evm))) {
    nextApprove = { ...approve.evm, gasPrice: nextSwap.gasPrice, maxFee: nextSwap.maxFee, maxPriorityFee: nextSwap.maxPriorityFee };
  } else {
    nextApprove = { ...approve.evm, gasPrice: scale(approve.evm.gasPrice, feeRatio), maxFee: scale(approve.evm.maxFee, feeRatio), maxPriorityFee: scale(approve.evm.maxPriorityFee, feeRatio) };
    const cap = number(nextApprove.maxFee);
    const tip = number(nextApprove.maxPriorityFee);
    if (cap && tip?.gt(cap)) nextApprove.maxPriorityFee = hex(cap);
  }
  nextApprove.gas = scale(approve.evm.gas, gasRatio) ?? approve.evm.gas;
  result.transactionApprove = { ...approve, evm: nextApprove };
  return result;
}
