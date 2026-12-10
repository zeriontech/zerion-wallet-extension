export type ExchangeOrderLegStatus =
  | { error: string }
  | { resting: { oid: number } }
  | { filled: { totalSz: string; avgPx: string; oid: number } }
  | { success: unknown }
  | Record<string, unknown>;
export interface ExchangeOrderResponseBody {
  type: 'order';
  data: { statuses: ExchangeOrderLegStatus[] };
}
export interface ExchangeResponseSuccess {
  status: 'ok';
  response: ExchangeOrderResponseBody | unknown;
}
export interface ExchangeResponseError {
  status: 'err';
  response: string;
}
export type ExchangeResponse = ExchangeResponseSuccess | ExchangeResponseError;
export function isOrderResponseBody(body: unknown): body is ExchangeOrderResponseBody {
  const value = body as { type?: unknown; data?: { statuses?: unknown } } | null;
  return value?.type === 'order' && Array.isArray(value.data?.statuses);
}
export function getOrderLegError(status: ExchangeOrderLegStatus): string | null {
  return status &&
    typeof status === 'object' &&
    'error' in status &&
    typeof status.error === 'string'
    ? status.error
    : null;
}
