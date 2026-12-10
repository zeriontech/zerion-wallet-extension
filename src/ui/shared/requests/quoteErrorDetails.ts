export interface QuoteErrorDetails { title: string | null; detail: string | null; dappName: string | null; dappUrl: string | null }

const text = (value: unknown) => typeof value === 'string' && value.trim().length ? value : null;

export function parseQuoteErrorDetails(payload: unknown): QuoteErrorDetails | null {
  if (payload == null || typeof payload !== 'object') return null;
  const errors = (payload as { errors?: unknown }).errors;
  if (!Array.isArray(errors) || errors[0] == null || typeof errors[0] !== 'object') return null;
  const item = errors[0] as Record<string, unknown>;
  const result = { title: text(item.title), detail: text(item.detail), dappName: text(item.dappName), dappUrl: text(item.dappUrl) };
  return result.title || result.detail ? result : null;
}

export function parseQuoteErrorDetailsFromText(value: string): QuoteErrorDetails | null {
  try { return parseQuoteErrorDetails(JSON.parse(value)); } catch { return null; }
}
