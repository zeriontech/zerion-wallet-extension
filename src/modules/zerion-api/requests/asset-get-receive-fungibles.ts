import type { ClientOptions } from '../shared'; import { ZerionHttpClient } from '../shared'; import type { Fungible } from '../types/Fungible'; import type { ZerionApiContext } from '../zerion-api-bare';
export interface Params { chain?: string; currency: string }
export type ReceiveFungibles = { popular: Fungible[]; others: Fungible[] };
export interface Response { data: ReceiveFungibles; meta: null; errors: null }
export function assetGetReceiveFungibles(this: ZerionApiContext, { chain, currency }: Params, options?: ClientOptions) { const query = new URLSearchParams({ currency }); if (chain != null) query.set('chain', chain); return ZerionHttpClient.get<Response>({ endpoint: `asset/get-receive-fungibles/v1?${query}`, ...options }, this.getKyOptions()); }
