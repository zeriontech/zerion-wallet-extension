import type { TransactionMultichainBackend } from '../../../shared/types/Quote';
import type { ClientOptions } from '../shared';
import { CLIENT_DEFAULTS, ZerionHttpClient } from '../shared';
import type { ZerionApiContext } from '../zerion-api-bare';
import type { Amount } from '../types/Amount';
import type { NetworkFeeType } from '../types/NetworkFeeType';
import type { TransactionPrepareError } from '../types/TransactionPrepareError';
export interface Params { currency: string; chain: string; from: string; to: string; assetId: string; amount?: string; max?: boolean; data?: string }
export interface Response { data: { inputAmount: Amount; error: TransactionPrepareError | null; networkFee: NetworkFeeType | null; transactionSend: TransactionMultichainBackend | null }; meta: null; errors: null }
export async function transactionGetSend(this: ZerionApiContext, params: Params, options: ClientOptions = CLIENT_DEFAULTS) {
  const query = new URLSearchParams(); for (const key of ['currency', 'chain', 'from', 'to', 'assetId'] as const) query.set(key, params[key]);
  if (params.max) query.set('max', 'true'); else if (params.amount != null) query.set('amount', params.amount); if (params.data != null) query.set('data', params.data);
  return ZerionHttpClient.get<Response>({ endpoint: `transaction/get-send/v1?${query}`, headers: { 'Zerion-Wallet-Provider': await this.getAddressProviderHeader(params.from) }, ...options }, this.getKyOptions());
}
