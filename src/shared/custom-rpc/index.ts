import { isObj } from '../isObj';

export interface RpcRequest<T = unknown> { id: string; method: string; params?: T }
export interface RpcResult<T = unknown> { id: string; result: T }
export interface RpcError { id: string; error: { code: number; message: string } }
export type RpcResponse<T = unknown> = RpcResult<T> | RpcError;
export const isRpcResult = <T = unknown>(value: unknown): value is RpcResult<T> => isObj(value) && 'id' in value && 'result' in value;
export const isRpcError = (value: unknown): value is RpcError => isObj(value) && 'id' in value && 'error' in value;
export const isRpcResponse = <T = unknown>(value: unknown): value is RpcResponse<T> => isRpcResult<T>(value) || isRpcError(value);
export const isRpcRequest = (value: unknown): value is RpcRequest => isObj(value) && 'id' in value && 'method' in value;
export type RpcRequestWithContext<T> = { id: number; jsonrpc: '2.0'; method: string; params: { params: T; context: { chainId: string } } };
export function isRpcRequestWithContext<T>(value: unknown): value is RpcRequestWithContext<T> {
  return isObj(value) && isObj(value.params) && 'params' in value.params && 'context' in value.params;
}
export function requestWithContextToRpcRequest<T>(request: RpcRequestWithContext<T>) {
  return { id: request.id, jsonrpc: request.jsonrpc, method: request.method, params: request.params.params };
}
