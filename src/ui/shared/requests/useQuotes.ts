import type { QuotesError } from './QuotesError';
export interface QuotesData<T> { quotes: T[] | null; isLoading: boolean; done: boolean; error: QuotesError | null; refetch: () => void }
