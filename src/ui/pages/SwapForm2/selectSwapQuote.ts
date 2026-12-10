import { isExecutableQuote, type Quote2 } from 'src/shared/types/Quote';

export function selectDefaultQuote<T extends Quote2>(quotes: T[] | null): T | null {
  return quotes?.find(isExecutableQuote) ?? quotes?.find(({ error }) => error != null) ?? null;
}

export function selectSwapQuote<T extends Quote2>({ quotes, userQuoteId }: { quotes: T[] | null; userQuoteId: string | null }): T | null {
  return quotes?.find(({ contractMetadata }) => contractMetadata.id === userQuoteId) ?? selectDefaultQuote(quotes);
}
