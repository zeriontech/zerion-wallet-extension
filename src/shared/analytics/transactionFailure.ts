import { isObj } from '../isObj';
export type TransactionErrorStage = 'sign' | 'broadcast';
export interface TransactionFailure { message: string; code: string; stage: TransactionErrorStage; nodeMessage: string | null; address: string | null }
export type TransactionFailureDetails = Pick<TransactionFailure, 'code' | 'nodeMessage'>;
export const redactAddresses = (text: string) => text.replace(/0x[0-9a-f]{40,}/gi, '0x…').replace(/\b[0-9a-f]{40,}\b/gi, '…').replace(/\b[1-9A-HJ-NP-Za-km-z]{32,}\b/g, '…');
type NodeError = { code: number; message: string };
export function findNodeError(value: unknown, depth = 0): NodeError | null {
  if (isObj(value) && typeof value.code === 'number' && typeof value.message === 'string') return value as NodeError;
  if (depth >= 3) return null;
  if (typeof value === 'string') { try { return findNodeError(JSON.parse(value), depth + 1); } catch { return null; } }
  if (!isObj(value)) return null;
  for (const nested of [value.error, value.info, value.body]) { const found = findNodeError(nested, depth + 1); if (found) return found; }
  return null;
}
export function classifyEvmBroadcastError(error: unknown): TransactionFailureDetails {
  const node = findNodeError(error);
  if (!node) return { code: 'broadcast.transport', nodeMessage: null };
  const text = node.message.toLowerCase();
  const kind = text.includes('already known') || text.includes('alreadyknown') || text.startsWith('known transaction') ? 'already_known'
    : text.includes('nonce too low') || text.includes('oldnonce') ? 'nonce_too_low'
      : text.includes('insufficient') && text.includes('funds') ? 'insufficient_funds'
        : text.includes('underpriced') ? 'underpriced'
          : node.code === -32603 || ['internal', 'forwarding', 'timeout'].some((word) => text.includes(word)) || text.startsWith('post "') ? 'server_error' : 'rejected';
  return { code: `broadcast.${kind}`, nodeMessage: node.message };
}
export const classifySolanaBroadcastError = (error: unknown): TransactionFailureDetails => isObj(error) && typeof error.transactionMessage === 'string' ? { code: 'web3.send_failed', nodeMessage: error.transactionMessage } : { code: 'broadcast.failed', nodeMessage: null };
export function classifySignError(error: unknown): TransactionFailureDetails { const message = error instanceof Error ? error.message : typeof error === 'string' ? error : ''; return { code: message.toLowerCase().includes('reject') ? 'sign.user_rejected' : 'sign.failed', nodeMessage: null }; }
