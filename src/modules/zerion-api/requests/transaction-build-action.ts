import type { TransactionMultichainBackend } from '../../../shared/types/Quote';
import type { ClientOptions } from '../shared';
import { CLIENT_DEFAULTS, ZerionHttpClient } from '../shared';
import type { ZerionApiContext } from '../zerion-api-bare';
import type { ResponseBody } from './ResponseBody';
export interface Params { actionId: string }
export type Response = ResponseBody<{ quoteId: string; transaction: TransactionMultichainBackend; intent: null }>;
export function transactionBuildAction(this: ZerionApiContext, params: Params, options: ClientOptions = CLIENT_DEFAULTS) { return ZerionHttpClient.post<Response>({ endpoint: 'transaction/build-action/v1', body: JSON.stringify({ actionId: params.actionId }), ...options }, { ...this.getKyOptions(), retry: 0 }); }
