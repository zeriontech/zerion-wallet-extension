export function getError(value: unknown, fallback = new Error('Unknown Error')): Error {
  if (value == null) return fallback;
  if (value instanceof Error) return value;
  if (typeof Response !== 'undefined' && value instanceof Response) return new Error(`${value.status} ${value.statusText}`);
  if (typeof value === 'string') return new Error(value);
  if (typeof value !== 'object' || Array.isArray(value)) return fallback;
  const object = value as Record<string, unknown>;
  if (typeof object.message === 'string') return Object.assign(new Error(object.message), object);
  if ('error' in object) return getError(object.error, fallback);
  return fallback;
}
