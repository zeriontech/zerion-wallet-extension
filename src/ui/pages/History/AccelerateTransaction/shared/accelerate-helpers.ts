import { BigNumber } from '@ethersproject/bignumber';
import type { BigNumberish } from 'ethers';
import type {
  AnyAddressAction,
  LocalAddressAction,
} from 'src/modules/ethereum/transactions/addressAction';
import { isLocalAddressAction } from 'src/modules/ethereum/transactions/addressAction';
import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import type { TransactionObject } from 'src/modules/ethereum/transactions/types';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { omit } from 'src/shared/omit';
import { valueToHex } from 'src/shared/units/valueToHex';

export function fromAddressActionTransaction(
  transaction: (TransactionObject['transaction'] | LocalAddressAction['rawTransaction']) & {
    gasLimit?: BigNumberish;
    gasPrice?: BigNumberish;
    maxFeePerGas?: BigNumberish;
    maxPriorityFeePerGas?: BigNumberish;
    value?: BigNumberish;
  },
) {
  const result = omit(transaction, [
    'chain',
    'confirmations',
    'fee',
    'status',
    'r',
    's',
    'v',
    'hash',
    'blockNumber',
    'blockHash',
    'timestamp',
    'raw',
    'wait',
  ]) as Record<string, unknown>;
  for (const [key, value] of Object.entries(result)) {
    if (BigNumber.isBigNumber(value)) result[key] = BigNumber.from(value).toHexString();
  }
  return result as IncomingTransaction;
}

export function removeGasPrice(tx: IncomingTransaction) {
  return omit(tx, ['gasPrice', 'maxFeePerGas', 'maxPriorityFeePerGas']);
}

export function increaseGasPrices(chainGasPrices: ChainGasPrice | null): ChainGasPrice | null {
  if (!chainGasPrices) return null;
  const { classic, eip1559 } = chainGasPrices.fast;
  if (!classic && !eip1559) return chainGasPrices;
  return {
    ...chainGasPrices,
    fast: {
      ...chainGasPrices.fast,
      classic: classic ? Math.round(classic * 1.1) : classic,
      eip1559: eip1559
        ? {
            ...eip1559,
            maxFee: Math.round(eip1559.maxFee * 1.1),
            priorityFee: Math.round(eip1559.priorityFee * 1.1),
          }
        : eip1559,
    },
  };
}

export function createCancelTransaction({
  from,
  nonce,
  chainId,
}: {
  from: string;
  nonce: number;
  chainId: string;
}) {
  return { from, to: from, value: valueToHex(0), chainId, data: '0x', nonce };
}

function numeric(value: BigNumberish) {
  return Number(value === '0x' ? '0x0' : valueToHex(value));
}

export function isCancelTx(addressAction: AnyAddressAction) {
  if (!isLocalAddressAction(addressAction)) return false;
  const action = addressAction as Record<string, unknown> & {
    address?: string;
    rawTransaction?: { from?: string; value?: BigNumberish; data?: BigNumberish };
  };
  const { from, value, data } = action.rawTransaction ?? {};
  if (!from || !action.address || normalizeAddress(from) !== normalizeAddress(action.address))
    return false;
  if (!value && !data) return true;
  return Boolean(value && data && numeric(value) === 0 && numeric(data) === 0);
}
