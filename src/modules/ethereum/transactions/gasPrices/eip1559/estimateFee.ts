import BigNumber from 'bignumber.js';
import type { EIP1559 } from '../../../../../shared/types/TransactionConfiguration';
export function estimateFee({ gas, eip1559, baseFee }: { gas: string | number; eip1559: EIP1559; baseFee: number }) { return new BigNumber(gas).times(Math.min(baseFee + (eip1559.priorityFee || 0), eip1559.maxFee)); }
