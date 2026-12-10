import type { PortMessageChannel } from 'src/shared/PortMessageChannel';
export type ExtractChannelMethods<T> = { [K in keyof T as T[K] extends (...args: never[]) => Promise<unknown> ? K : never]: T[K] };
export type RPCApi<T> = { [K in keyof ExtractChannelMethods<T>]: T[K] extends (arg: infer P) => Promise<infer R> ? { params: P; result: R } : never };
export type RPCPort<Implementation> = Omit<PortMessageChannel, 'request'> & {
  request<K extends keyof ExtractChannelMethods<Implementation>>(method: K, ...args: ExtractChannelMethods<Implementation>[K] extends (...args: infer A) => unknown ? A : never): ExtractChannelMethods<Implementation>[K] extends (...args: never[]) => infer R ? R : never;
};
