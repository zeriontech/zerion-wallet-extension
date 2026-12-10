import type { ClientOptions } from '../shared';
import { CLIENT_DEFAULTS, ZerionHttpClient } from '../shared';
import type { ZerionApiContext } from '../zerion-api-bare';
export interface Params { assetId: string; wallet?: string }
export function assetReportSpam(this: ZerionApiContext, { assetId, wallet }: Params, options: ClientOptions = CLIENT_DEFAULTS) { return ZerionHttpClient.post({ endpoint: 'asset/report-spam/v1', body: JSON.stringify(wallet ? { assetId, wallet } : { assetId }), ...options }, this.getKyOptions()); }
