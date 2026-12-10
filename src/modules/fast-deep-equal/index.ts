export function equal<T>(a: unknown, b: T): a is T {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (a instanceof RegExp && b instanceof RegExp) return a.source === b.source && a.flags === b.flags;
  if (a instanceof Date && b instanceof Date) return a.valueOf() === b.valueOf();
  const left = Object.keys(a as object);
  const right = Object.keys(b as object);
  return left.length === right.length && left.every((key) =>
    Object.hasOwn(b as object, key) && equal((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
}
