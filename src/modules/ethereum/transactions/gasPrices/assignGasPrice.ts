import { ethers } from 'ethers';
import type { IncomingTransaction } from '../../types/IncomingTransaction';
import type { GasPriceObject } from './GasPriceObject';
export function assignGasPrice<T extends Partial<IncomingTransaction>>(transaction: T, prices: GasPriceObject) {
  const legacy = prices.classic || prices.optimistic?.underlying.classic || (prices.classic ?? prices.optimistic?.underlying.classic), modern = prices.eip1559 || prices.optimistic?.underlying.eip1559;
  if (modern) { delete transaction.gasPrice; if (transaction.type != null && Number(transaction.type) <= 2) delete transaction.type; return Object.assign(transaction, { maxFeePerGas: ethers.toQuantity(modern.maxFee), maxPriorityFeePerGas: ethers.toQuantity(Math.min(modern.priorityFee, modern.maxFee)) }); }
  if (legacy != null) { delete transaction.maxFeePerGas; delete transaction.maxPriorityFeePerGas; delete transaction.type; return Object.assign(transaction, { gasPrice: ethers.toQuantity(legacy) }); }
  throw new Error('gasPrice object must include either classic or eip1559 field');
}
