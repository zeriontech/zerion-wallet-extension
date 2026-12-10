import type { ClientOptions } from '../shared';
import { CLIENT_DEFAULTS, ZerionHttpClient } from '../shared';
import type { ChainFullInfo } from '../types/ChainFullInfo';
import type { ZerionApiContext } from '../zerion-api-bare';
import type { ResponseBody } from './ResponseBody';
export interface Params { includeTestnets?: boolean; supportedOnly?: boolean; searchQuery?: string }
export type Response = ResponseBody<ChainFullInfo[]>;
export function chainList(this: ZerionApiContext, params: Params, options: ClientOptions = CLIENT_DEFAULTS) { const query = new URLSearchParams(); if (params.includeTestnets != null) query.set('includeTestnets', String(params.includeTestnets)); if (params.supportedOnly != null) query.set('supportedOnly', String(params.supportedOnly)); if (params.searchQuery) query.set('searchQuery', params.searchQuery); return ZerionHttpClient.get<Response>({ endpoint: `chain/list/v1?${query}`, ...options }, this.getKyOptions()); }
