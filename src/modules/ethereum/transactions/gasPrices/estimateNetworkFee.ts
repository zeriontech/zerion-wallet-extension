import BigNumber from 'bignumber.js';
import type { IncomingTransaction } from '../../types/IncomingTransaction';
import type { ChainId } from '../ChainId';
import type { GasPriceObject } from './GasPriceObject';
import type { ChainGasPrice } from './types';
import { createOptimisticFee } from './optimistic/fee';
import { hexifyTxValues } from './hexifyTxValues';
import { resolveChainId } from '../resolveChainId';
export interface EstimatedFeeValue { estimatedFee: number | BigNumber; maxFee?: number | BigNumber; type: 'eip1559' | 'classic' | 'optimistic' }
export async function estimateNetworkFee({ address, gas, expectedGas, gasPrices, gasPrice, transaction, getNonce }: { address: string | null; gas: string | number | null; expectedGas?: number | null; gasPrices: ChainGasPrice | null; gasPrice: GasPriceObject | null; transaction: IncomingTransaction | null; getNonce: (address: string, chainId: ChainId) => Promise<number> }): Promise<EstimatedFeeValue | null> {
  if (!gas) return null;
  const limit = Number(gas), units = expectedGas && expectedGas > 0 ? Math.min(expectedGas, limit) : limit;
  const chainId = transaction ? resolveChainId(transaction) : null;
  const triesOptimistic = Boolean(gasPrices?.fast.optimistic);
  const optimistic = gasPrices?.fast && transaction && address ? await createOptimisticFee({ gasPriceInfo: gasPrices.fast, transaction: hexifyTxValues({ transaction }), gasLimit: gas, gasPriceObject: gasPrice, getNonce: () => chainId ? getNonce(address, chainId) : Promise.resolve(0) }) : null;
  if (triesOptimistic) return optimistic ? { ...optimistic, type: 'optimistic' } : null;
  if (!gasPrice) return null;
  if (gasPrice.eip1559 && gasPrices?.fast.eip1559) { const price = Math.min(gasPrice.eip1559.maxFee, gasPrices.fast.eip1559.baseFee + gasPrice.eip1559.priorityFee); return { estimatedFee: new BigNumber(units).times(price), maxFee: limit * gasPrice.eip1559.maxFee, type: 'eip1559' }; }
  if (gasPrice.classic != null) return { estimatedFee: units * Number(gasPrice.classic), maxFee: limit * Number(gasPrice.classic), type: 'classic' };
  return null;
}
