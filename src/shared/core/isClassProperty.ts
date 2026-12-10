export function isClassProperty<T, K extends keyof T>(object: T, method: string | K): method is K {
  let cursor: object | null = object as object;
  while (cursor) { if (Object.prototype.hasOwnProperty.call(cursor, method)) return true; cursor = Object.getPrototypeOf(cursor); }
  return false;
}
