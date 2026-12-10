import BigNumber from 'bignumber.js';
import { formatCurrencyValueExtra } from 'src/shared/units/formatCurrencyValue';
import { formatTokenValue } from 'src/shared/units/formatTokenValue';
import { noValueDash } from 'src/shared/typography';
import type { NetworkFeeQuote } from './getNetworkFeeForSpeed';

export interface NetworkFeeFormatFallbacks {
  fallbackFiatValue?: number | null;
  fallbackSymbol?: string | null;
  currency?: string | null;
}

export function formatNetworkFee(
  quote: NetworkFeeQuote,
  ratio = 1,
  { fallbackFiatValue = null, fallbackSymbol = null, currency: fallbackCurrency = null }: NetworkFeeFormatFallbacks = {},
): string {
  const fee = quote.networkFee;
  if (fee?.free) return 'Free';
  if (fee?.amount?.value != null) return formatCurrencyValueExtra(fee.amount.value * ratio, 'en', fee.amount.currency!, { zeroRoundingFallback: 0.01 });
  const code = fallbackCurrency ?? fee?.amount?.currency;
  if (fallbackFiatValue != null && code) return formatCurrencyValueExtra(fallbackFiatValue * ratio, 'en', code, { zeroRoundingFallback: 0.01 });
  if (fee?.amount?.quantity) {
    const quantity = ratio === 1 ? fee.amount.quantity : new BigNumber(fee.amount.quantity).times(ratio).toFixed();
    const symbol = (fee.fungible as { symbol?: string } | null | undefined)?.symbol;
    return formatTokenValue(quantity, symbol ?? fallbackSymbol ?? '');
  }
  return noValueDash;
}
