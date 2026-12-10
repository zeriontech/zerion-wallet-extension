export function formatJsonRpcResultForPort<T = unknown>(id: number, result: T) {
  return { id, jsonrpc: '2.0' as const, result: result === undefined ? null : result };
}
