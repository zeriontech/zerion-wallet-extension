import { getError } from './getError';

export function getEthersError(value: unknown): Error {
  const object = value as { error?: { error?: unknown }; body?: unknown };
  if (object?.error?.error instanceof Error) return object.error.error;
  if (typeof object?.body === 'string') {
    try { return getError(JSON.parse(object.body)); } catch { return getError(value); }
  }
  return getError(value);
}
