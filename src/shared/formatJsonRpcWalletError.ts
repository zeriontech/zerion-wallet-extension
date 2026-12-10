import { toEnumerableError } from './errors/toEnumerableError';

export function formatJsonRpcWalletError(id: number, error: Error) {
  return {
    id,
    jsonrpc: '2.0' as const,
    error:
      error && typeof error !== 'string' && 'code' in error
        ? toEnumerableError(error)
        : { code: -32603, message: error?.message || String(error) },
  };
}
