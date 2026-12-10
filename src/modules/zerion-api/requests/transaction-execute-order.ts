import type { ClientOptions } from '../shared';
import { CLIENT_DEFAULTS, ZerionHttpClient } from '../shared';
import type { ZerionApiContext } from '../zerion-api-bare';
import type { ResponseBody } from './ResponseBody';
export interface ExecuteOrderPayload { quoteId: string; signatureSwap: string; signatureApprove?: string }
export type Response = ResponseBody<{ orderId: string }>;
export function transactionExecuteOrder(this: ZerionApiContext, params: ExecuteOrderPayload, options: ClientOptions = CLIENT_DEFAULTS) {
  const body: ExecuteOrderPayload = { quoteId: params.quoteId, signatureSwap: params.signatureSwap };
  if (params.signatureApprove) body.signatureApprove = params.signatureApprove;
  return ZerionHttpClient.post<Response>({ endpoint: 'transaction/execute-order/v1', body: JSON.stringify(body), ...options }, { ...this.getKyOptions(), retry: 0 });
}
