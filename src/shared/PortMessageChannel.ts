import browser from 'webextension-polyfill';
import { formatJsonRpcRequestPatched } from './custom-rpc/formatJsonRpcRequestPatched';
import { invariant } from './invariant';

export class PortMessageChannel {
  port: browser.Runtime.Port | undefined;
  private pending = new Map<number, { resolve(value: unknown): void; reject(value: unknown): void; request: unknown }>();
  constructor(public name: string | { name: string }) { if (typeof name === 'object') this.name = name.name; }
  initialize() {
    this.port = browser.runtime.connect({ name: this.name as string });
    this.port.onMessage.addListener((message: { id?: number; result?: unknown; error?: unknown }) => {
      const entry = message.id == null ? undefined : this.pending.get(message.id);
      if (!entry) return;
      this.pending.delete(message.id!);
      'error' in message ? entry.reject(message.error) : entry.resolve(message.result);
    });
    for (const { request } of this.pending.values()) this.port.postMessage(request);
  }
  request<Method extends string, Params = undefined, Result = unknown>(method: Method, params?: Params, id?: number): Promise<Result> {
    invariant(this.port, `Port not initialized: (${this.name})`);
    const request = formatJsonRpcRequestPatched(method, params, id);
    const promise = new Promise<Result>((resolve, reject) => this.pending.set(request.id, { resolve: resolve as (v: unknown) => void, reject, request }));
    this.port.postMessage(request);
    return promise;
  }
}
