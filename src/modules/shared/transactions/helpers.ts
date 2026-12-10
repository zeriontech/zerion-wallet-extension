import type { SignTransactionResult } from '../../../shared/types/SignTransactionResult';
export function ensureSolanaResult(result: SignTransactionResult) { if (!('solana' in result) || !result.solana) throw new Error('Expected Solana transaction result'); return result.solana; }
export function getTxSender(result: SignTransactionResult) { return 'solana' in result ? result.solana!.from : result.evm!.from; }
