import ky from 'ky';
import { HYPERLIQUID_EXCHANGE_URL } from '../constants';
import type { ExchangeRequestBody } from '../actions/types';
import type { ExchangeResponse } from './submitExchangeAction.types';
export * from './submitExchangeAction.types';
export const submitExchangeAction = (body: ExchangeRequestBody): Promise<ExchangeResponse> =>
  ky.post(HYPERLIQUID_EXCHANGE_URL, { json: body, timeout: 30000 }).json();
