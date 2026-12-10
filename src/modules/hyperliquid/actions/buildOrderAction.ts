import type {
  BuilderPayload,
  ExchangeOrderType,
  ExchangePlaceOrderAction,
  ExchangePlaceOrderPayload,
  OrderGrouping,
} from './types';
export const buildIocLimitOrderType = (): ExchangeOrderType => ({ limit: { tif: 'Ioc' } });
export const buildTriggerOrderType = (args: {
  triggerPx: string;
  isMarket: boolean;
  tpsl: 'tp' | 'sl';
}): ExchangeOrderType => ({ trigger: args });
export function buildOrderAction({
  orders,
  grouping,
  builder,
}: {
  orders: ExchangePlaceOrderPayload[];
  grouping: OrderGrouping;
  builder?: BuilderPayload;
}): ExchangePlaceOrderAction {
  return builder
    ? { type: 'order', orders, grouping, builder }
    : { type: 'order', orders, grouping };
}
