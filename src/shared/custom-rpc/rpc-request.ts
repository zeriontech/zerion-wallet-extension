import { formatJsonRpcRequestPatched } from './formatJsonRpcRequestPatched';

export async function fulfillRpcRequest<T>(url: string, request: { id: number; method: string }) {
  if (!request || typeof request.method !== 'string') {
    console.warn('not a request:', request);
    return Promise.reject('not a request');
  }
  try {
    const response = await fetch(url, { method: 'POST', body: JSON.stringify(request), headers: { 'Content-Type': 'application/json' } });
    const data = await response.json();
    if (data && typeof data === 'object' && ('result' in data || 'error' in data)) return data as { id: number; result: T } | { id: number; error: unknown };
    return { id: request.id, jsonrpc: '2.0', error: { code: -32603, message: 'Invalid Response' } };
  } catch (error) {
    return { id: request.id, jsonrpc: '2.0', error: { code: -32603, message: error instanceof Error ? error.message : String(error) } };
  }
}
export async function sendRpcRequest<T>(url: string, request: { method: string; params: unknown; id?: number }) {
  const response = await fulfillRpcRequest<T>(url, formatJsonRpcRequestPatched(request.method, request.params, request.id));
  if ('error' in response) throw response;
  return response;
}
