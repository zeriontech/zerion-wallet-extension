import { createNanoEvents } from 'nanoevents';
import type { ChainId } from '../../modules/ethereum/transactions/ChainId';
export type PollingTx = { standard: 'evm'; hash: string; chainId: ChainId; from: string; nonce: number } | { standard: 'solana'; signature: string; from: string; timestamp: number };
export class TransactionsPoller {
  private items = new Map<string, PollingTx>();
  private options: { getRpcUrlByChainId: (chainId: ChainId) => Promise<string | null>; getRpcUrlSolana: () => Promise<string | null> } | null = null;
  emitter = createNanoEvents<{ 'evm:mined': (receipt: any) => void; 'solana:mined': (signature: string, status: any) => void; 'evm:dropped': (hash: string) => void; 'solana:dropped': (signature: string) => void }>();
  setOptions(options: NonNullable<TransactionsPoller['options']>) { this.options = options; }
  add(values: PollingTx[]) { for (const value of values) this.items.set(value.standard === 'evm' ? value.hash : value.signature, value); }
  remove(id: string) { this.items.delete(id); }
}
