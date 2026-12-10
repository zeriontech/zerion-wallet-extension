import type { ClientOptions } from '../shared'; import { CLIENT_DEFAULTS, ZerionHttpClient } from '../shared'; import type { ChainFullInfo } from '../types/ChainFullInfo'; import type { ZerionApiContext } from '../zerion-api-bare'; import type { ResponseBody } from './ResponseBody';
export interface Params { eip155Id: number }
export type Response = ResponseBody<ChainFullInfo>;
export function chainGet(this: ZerionApiContext, params: Params, options: ClientOptions = CLIENT_DEFAULTS) { return ZerionHttpClient.get<Response>({ endpoint: `chain/get/v1?${new URLSearchParams({ eip155Id: String(params.eip155Id) })}`, ...options }, this.getKyOptions()); }
