import EventEmitter from 'events';
import type { IJsonRpcConnection, JsonRpcPayload, JsonRpcResult } from '@walletconnect/jsonrpc-utils';
import { isJsonRpcError, isJsonRpcResponse } from '@walletconnect/jsonrpc-utils';
import { formatJsonRpcRequestPatched } from '../../shared/custom-rpc/formatJsonRpcRequestPatched';
export class Connection extends EventEmitter implements IJsonRpcConnection {
  public events = new EventEmitter(); connected = false; connecting = false;
  constructor(public broadcastChannel: BroadcastChannel) { super(); broadcastChannel.addEventListener('message', (message) => { const data = message.data; if (data?.type === 'ethereumEvent' || data?.type === 'walletEvent') this.emit(data.type, { event: data.event, value: data.value }); else this.emit('payload', data); }); }
  rpcRequest = (method: string, params: unknown) => this.send(formatJsonRpcRequestPatched(method, params || []));
  async open() { this.connected = true; }
  async close() {}
  send<Result = unknown>(payload: JsonRpcPayload): Promise<Result> { this.broadcastChannel.postMessage(payload); return this.getPromise(payload.id); }
  getPromise<T>(id: number): Promise<T> { return new Promise((resolve, reject) => { const handler = (event: MessageEvent<JsonRpcResult>) => { if (event.data.id !== id || !isJsonRpcResponse(event.data)) return; this.broadcastChannel.removeEventListener('message', handler); if (isJsonRpcError(event.data)) reject(event.data.error); else resolve(event.data.result as T); }; this.broadcastChannel.addEventListener('message', handler); }); }
}
