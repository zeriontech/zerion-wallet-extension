import type { ClientOptions } from '../shared';
import { CLIENT_DEFAULTS, ZerionHttpClient } from '../shared';
import type { ZerionApiContext } from '../zerion-api-bare';
export interface DismissActionProof { address: string; expireAt: number; signature: string }
export interface Params { actionId: string; proof: DismissActionProof }
export function transactionDismissAction(this: ZerionApiContext, params: Params, options: ClientOptions = CLIENT_DEFAULTS) {
  const { address, expireAt, signature } = params.proof;
  return ZerionHttpClient.post<unknown>({ endpoint: 'transaction/dismiss-action/v1', body: JSON.stringify({ actionId: params.actionId, proof: { address, expireAt, signature } }), ...options }, { ...this.getKyOptions(), retry: 0 });
}
