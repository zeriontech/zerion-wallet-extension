export function invariant<T>(value: T, message?: string | (() => string)): asserts value {
  if (!value) throw new Error(typeof message === 'function' ? message() : message || 'Invariant failed');
}
