import type { TransactionRequest } from 'ethers';
export type IncomingTransaction = TransactionRequest & { type?: null | string | number; to?: null | string; from?: null | string; gasLimit?: null | number | string; gas?: null | number | string; gasPrice?: null | number | string; maxPriorityFeePerGas?: null | number | string; maxFeePerGas?: null | number | string; value?: null | number | string; maxFeePerBlobGas?: null | number | string; chainId?: null | number | string };
export type IncomingTransactionAA = IncomingTransaction & { customData?: null | Record<string, unknown> };
export type SerializableTransactionRequest = Omit<IncomingTransactionAA, 'gas'> & { type?: null | number; value?: null | string; chainId?: null | number; gasLimit?: null | string };
export type IncomingTransactionWithChainId = IncomingTransaction & { chainId: string | number };
export type IncomingTransactionWithFrom = IncomingTransaction & { from: string };
