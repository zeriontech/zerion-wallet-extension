import { isCustomNetworkId } from '../chains/helpers';
import type { SerializableTransactionResponse } from '../types/TransactionResponsePlain';
export async function registerTransaction(transaction: SerializableTransactionResponse, chain: string, mode: 'default' | 'testnet') { if (isCustomNetworkId(chain)) return; const { ZerionAPI } = await import('../../zerion-api/zerion-api.background'); return ZerionAPI.transactionCollect({ hash: transaction.hash, chain }, { source: mode === 'testnet' ? 'testnet' : 'mainnet' }).catch(() => null); }
