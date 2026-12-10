import BigNumber from 'bignumber.js';
import { isNumeric } from 'src/shared/isNumeric';
import type { Amount } from 'src/modules/zerion-api/types/Amount';
import type { Quote2 } from 'src/shared/types/Quote';
import { ratioToPriceImpact, type PriceImpact } from './price-impact';

type FungibleKey = { chainId: string; fungibleId: string };
export type QuotePriceEntry = FungibleKey & { currency: string; price: number; receivedAt: number };
export type QuotePriceMemo = { input: QuotePriceEntry | null; output: QuotePriceEntry | null };
export const EMPTY_QUOTE_PRICE_MEMO: QuotePriceMemo = { input: null, output: null };

export function priceFromQuoteAmount(amount: Amount | null | undefined): number | null {
  if (amount?.value == null || !isNumeric(amount.quantity)) return null;
  const quantity = new BigNumber(amount.quantity);
  if (!quantity.gt(0)) return null;
  const result = new BigNumber(amount.value).div(quantity).toNumber();
  return Number.isFinite(result) ? result : null;
}

function updateEntry(previous: QuotePriceEntry | null, amount: Amount | null | undefined, key: FungibleKey, currency: string, now: number) {
  const price = priceFromQuoteAmount(amount);
  return price == null || (previous != null && now <= previous.receivedAt)
    ? previous
    : { ...key, currency, price, receivedAt: now };
}

export function nextQuotePriceMemo(prev: QuotePriceMemo, { quote, input, output, currency, now }: {
  quote: Quote2;
  input: FungibleKey;
  output: FungibleKey;
  currency: string;
  now: number;
}): QuotePriceMemo {
  return {
    input: updateEntry(prev.input, quote.inputAmount as Amount | undefined, input, currency, now),
    output: updateEntry(prev.output, quote.outputAmount as Amount, output, currency, now),
  };
}

export function selectEffectivePrice(entry: QuotePriceEntry | null, key: FungibleKey & { currency: string }, position: { price: number | null; updatedAt: number | null }): number | null {
  const matching = entry && entry.chainId === key.chainId && entry.fungibleId === key.fungibleId && entry.currency === key.currency;
  const newer = position.price == null || position.updatedAt == null || (entry != null && entry.receivedAt >= position.updatedAt);
  return matching && newer ? entry.price : position.price;
}

export function selectSwapFormFiat({ quote, resolvedInputAmount, inputPrice, outputPrice }: {
  quote: Quote2 | null;
  resolvedInputAmount: string | null;
  inputPrice: number | null;
  outputPrice: number | null;
}): { payFiat: BigNumber | null; receiveFiat: BigNumber | null; priceImpact: PriceImpact | null } {
  const validInput = resolvedInputAmount != null && isNumeric(resolvedInputAmount);
  const payFiat = validInput && inputPrice != null ? new BigNumber(resolvedInputAmount).times(inputPrice) : null;
  const output = quote?.outputAmount?.quantity;
  const receiveFiat = outputPrice != null && output != null && isNumeric(output) ? new BigNumber(output).times(outputPrice) : null;
  const ratio = payFiat?.gt(0) && receiveFiat?.gt(0) ? receiveFiat.minus(payFiat).div(payFiat).toNumber() : null;
  return { payFiat, receiveFiat, priceImpact: validInput ? ratioToPriceImpact(ratio) : null };
}
