import type { QuoteErrorDetails } from './quoteErrorDetails';
export class QuotesError extends Error {
  name = 'QuotesError';
  constructor(message: string, public status: number, public details: QuoteErrorDetails | null = null) { super(message); }
}
