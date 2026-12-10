import { Transaction, VersionedTransaction } from '@solana/web3.js';
import { base64ToUint8Array, uint8ArrayToBase64 } from '../../crypto/convert';
import type { StringBase64 } from '../../../shared/types/StringBase64';
import type { SolTransaction } from '../SolTransaction';
export function solFromBase64(base64: StringBase64): SolTransaction { const bytes = base64ToUint8Array(base64); try { return Transaction.from(bytes); } catch { return VersionedTransaction.deserialize(bytes); } }
export function solToBase64(transaction: SolTransaction, { requireAllSignatures } = { requireAllSignatures: false }): StringBase64 { return uint8ArrayToBase64(transaction.serialize({ requireAllSignatures })) as StringBase64; }
