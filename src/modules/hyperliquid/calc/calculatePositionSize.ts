import { formatOrderPrice, formatOrderSize } from './formatOrderPriceAndSize';
export function calculatePositionSize({
  margin,
  leverage,
  entryPrice,
  szDecimals,
}: {
  margin: number;
  leverage: number;
  entryPrice: number;
  szDecimals: number;
}): number {
  const price = formatOrderPrice(entryPrice, szDecimals);
  return price ? formatOrderSize((margin * leverage) / price, szDecimals) : 0;
}
