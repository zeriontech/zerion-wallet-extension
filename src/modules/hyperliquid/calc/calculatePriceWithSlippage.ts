import { DEFAULT_SLIPPAGE } from '../constants';
import { formatOrderPrice } from './formatOrderPriceAndSize';
export function calculatePriceWithSlippage({
  basePrice,
  isLong,
  szDecimals,
  slippage = DEFAULT_SLIPPAGE,
}: {
  basePrice: number;
  isLong: boolean;
  szDecimals: number;
  slippage?: number;
}): number {
  const price = formatOrderPrice(basePrice, szDecimals),
    factor = 1 + slippage;
  return formatOrderPrice(isLong ? price * factor : price / factor, szDecimals);
}
