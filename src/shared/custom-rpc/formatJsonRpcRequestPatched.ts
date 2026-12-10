import { getPayloadId } from './getPayloadId';
export function formatJsonRpcRequestPatched<T = unknown>(method: string, params: T, maybeId?: number) {
  return { id: maybeId ?? getPayloadId(), jsonrpc: '2.0' as const, method, params };
}
