import BigNumber from 'bignumber.js';
import type { Quote2 } from 'src/shared/types/Quote';
import type { PriceImpactOverride } from './store-types';

function rescale<T extends Quote2['outputAmount']>(amount: T, factor: number): T {
  if (!amount) return amount;
  const value = amount as T & { quantity: string; value?: number | null; usdValue?: number | null };
  return { ...amount, quantity: new BigNumber(value.quantity).times(factor).toFixed(), value: value.value == null ? value.value : value.value * factor, usdValue: value.usdValue == null ? value.usdValue : value.usdValue * factor } as T;
}
export function applyPriceImpactOverride({ quotes, inputFiatValue, override }: { quotes: Quote2[] | null; inputFiatValue: number | null; override: PriceImpactOverride }): Quote2[] | null {
  if (!quotes || override === 'off') return quotes;
  const ratio = 1 - Number(override) / 100;
  return quotes.map((quote) => {
    const input = (quote.inputAmount as { value?: number | null } | undefined)?.value ?? inputFiatValue;
    const output = (quote.outputAmount as { value?: number | null }).value;
    if (!input || input <= 0 || !output || output <= 0) return quote;
    const factor = input * ratio / output;
    if (!Number.isFinite(factor) || factor <= 0) return quote;
    return {
      ...quote,
      outputAmount: rescale(quote.outputAmount, factor),
      outputAmountAfterFees: rescale(quote.outputAmountAfterFees, factor),
      minimumOutputAmount: rescale(quote.minimumOutputAmount, factor),
      rate: quote.rate?.length >= 2 ? quote.rate.map((item, index) => index === 1 ? { ...item, value: item.value * factor } : item) : quote.rate,
    };
  });
}
