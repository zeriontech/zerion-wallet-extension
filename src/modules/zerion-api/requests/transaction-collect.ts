import type { ClientOptions } from '../shared'; import { ZerionHttpClient } from '../shared'; import type { ZerionApiContext } from '../zerion-api-bare'; import type { ResponseBody } from './ResponseBody';
export interface Params { hash: string; chain: string } export type Response = ResponseBody<null>;
export function transactionCollect(this: ZerionApiContext, params: Params, options?: ClientOptions) { return ZerionHttpClient.post<Response>({ endpoint: 'transaction/collect/v1', body: JSON.stringify(params), ...options }, this.getKyOptions()); }
