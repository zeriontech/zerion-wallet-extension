import { BigNumber } from '@ethersproject/bignumber';
import type { ethers } from 'ethers';
import type { SerializableTransactionResponse } from 'src/modules/ethereum/types/TransactionResponsePlain';
import { invariant } from 'src/shared/invariant';
import { valueToHex } from 'src/shared/units/valueToHex';

interface V5Transaction {
  hash?: string; to?: string; from?: string; nonce: number;
  gasLimit: BigNumber | string; gasPrice?: BigNumber | string;
  data: string; value: BigNumber | string; chainId: BigNumber | number;
  r?: string; s?: string; v?: number; type?: number | null;
  maxPriorityFeePerGas?: BigNumber | string; maxFeePerGas?: BigNumber | string;
}
export interface EthersV5TransactionResponse extends V5Transaction {
  hash: string; from: string; blockNumber?: number; blockHash?: string; raw?: string;
}

function integer(value: BigNumber | number | string | bigint | null | undefined) {
  if (value == null) return null;
  return BigNumber.isBigNumber(value) ? BigInt(BigNumber.from(value).toHexString()) : BigInt(value);
}

export function v5ToPlainTransactionResponse(value: EthersV5TransactionResponse): SerializableTransactionResponse {
  return {
    blockHash: value.blockHash ?? null,
    blockNumber: value.blockNumber ?? null,
    chainId: valueToHex(integer(value.chainId)!),
    data: value.data,
    from: value.from,
    gasLimit: String(integer(value.gasLimit) ?? 0n),
    gasPrice: String(integer(value.gasPrice) ?? 0n),
    hash: value.hash,
    index: 0,
    maxFeePerBlobGas: null,
    maxFeePerGas: integer(value.maxFeePerGas)?.toString() ?? null,
    maxPriorityFeePerGas: integer(value.maxPriorityFeePerGas)?.toString() ?? null,
    nonce: Number(integer(value.nonce) ?? 0n),
    to: value.to ?? null,
    type: value.type ?? 0,
    value: String(integer(value.value) ?? 0n),
  };
}

export function toPlainTransactionResponse(value: Omit<ethers.TransactionResponse, 'gasPrice' | 'signature'> &
  Partial<Pick<ethers.TransactionResponse, 'gasPrice' | 'signature'>>): SerializableTransactionResponse {
  const text = (item: bigint | null | undefined) => item?.toString() ?? null;
  return {
    blockHash: value.blockHash, blockNumber: value.blockNumber, chainId: valueToHex(value.chainId),
    data: value.data, from: value.from, gasLimit: value.gasLimit.toString(),
    gasPrice: text(value.gasPrice), hash: value.hash, index: value.index,
    maxFeePerBlobGas: text(value.maxFeePerBlobGas), maxFeePerGas: text(value.maxFeePerGas),
    maxPriorityFeePerGas: text(value.maxPriorityFeePerGas), nonce: value.nonce,
    to: value.to, type: value.type, value: value.value.toString(),
  };
}

export function txPlainToEthersV5TransactionResponse(value: SerializableTransactionResponse): EthersV5TransactionResponse {
  return {
    chainId: BigNumber.from(value.chainId), data: value.data, from: value.from,
    gasLimit: value.gasLimit, hash: value.hash, nonce: value.nonce, value: value.value,
    blockHash: value.blockHash ?? undefined, blockNumber: value.blockNumber ?? undefined,
    gasPrice: value.gasPrice ?? undefined, maxFeePerGas: value.maxFeePerGas ?? undefined,
    maxPriorityFeePerGas: value.maxPriorityFeePerGas ?? undefined,
    to: value.to ?? undefined, type: value.type,
  };
}

export function toEthersV5TransactionResponse(value: Partial<ethers.TransactionResponse>): EthersV5TransactionResponse {
  invariant(value.chainId, 'chainId is required');
  invariant(value.from, 'from is required');
  invariant(value.hash, 'hash is required');
  invariant(value.nonce, 'nonce is required');
  return {
    chainId: Number(value.chainId), from: value.from, hash: value.hash, nonce: value.nonce,
    data: value.data || '', gasLimit: value.gasLimit?.toString() ?? '0',
    value: value.value?.toString() ?? '0', to: value.to ?? undefined,
    blockHash: value.blockHash ?? undefined, blockNumber: value.blockNumber ?? undefined,
    gasPrice: value.gasPrice?.toString(), maxFeePerGas: value.maxFeePerGas?.toString(),
    maxPriorityFeePerGas: value.maxPriorityFeePerGas?.toString(), type: value.type,
  };
}

export interface EthersV5TransactionReceiptStripped {
  to: string; from: string; contractAddress: string; blockHash: string;
  transactionHash: string; blockNumber: number; type: number; status?: number;
}
export function toEthersV5Receipt(value: ethers.TransactionReceipt): EthersV5TransactionReceiptStripped {
  return {
    to: value.to ?? '', from: value.from, contractAddress: value.contractAddress ?? '0x',
    blockHash: value.blockHash, transactionHash: value.hash, blockNumber: value.blockNumber,
    type: value.type, status: value.status ?? undefined,
  };
}
