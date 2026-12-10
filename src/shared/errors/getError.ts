import { getError as base } from './getErrorBase';

export function normalizeErrorMessage(error: Error) {
  if (error.message) return error;
  const copy = structuredClone(error);
  Object.defineProperty(copy, 'message', { value: error.name });
  return copy;
}
export const getError = (value: unknown) => normalizeErrorMessage(base(value));
