import type { Quote2 } from 'src/shared/types/Quote';
import { filterQuotesByIntentCapability, isExecutableQuote } from 'src/shared/types/Quote';

export function pickPerpsDepositQuote<T extends Quote2>(quotes: T[] | null): T | null {
  const supported = filterQuotesByIntentCapability(quotes, false);
  return supported?.find(isExecutableQuote) ?? null;
}
