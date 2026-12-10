import type { ClientOptions } from '../shared';
import { CLIENT_DEFAULTS, ZerionHttpClient } from '../shared';
import type { ZerionApiContext } from '../zerion-api-bare';
import type { ResponseBody } from './ResponseBody';
import type { PendingActionWire } from './wallet-get-actions';
export type OrderStatus = 'pending' | 'successful' | 'failed' | 'rejected';
export type OrderActionState = 'pending' | 'unsigned' | 'mined';
export type OrderActionWire = PendingActionWire & { state: OrderActionState };
export interface OrderFill { chain: string; hash: string }
export interface Params { orderId: string; currency?: string }
export type Response = ResponseBody<{ status: OrderStatus; fills: OrderFill[]; actions?: OrderActionWire[] | null }>;
export const isTerminalOrderStatus = (status: OrderStatus) => status !== 'pending';
export function transactionGetOrderStatus(this: ZerionApiContext, params: Params, options: ClientOptions = CLIENT_DEFAULTS) {
  const query = new URLSearchParams({ orderId: params.orderId }); if (params.currency) query.set('currency', params.currency);
  return ZerionHttpClient.get<Response>({ endpoint: `transaction/get-order-status/v1?${query}`, ...options }, { ...this.getKyOptions(), retry: 0 });
}
