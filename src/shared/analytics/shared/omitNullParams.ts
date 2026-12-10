export function omitNullParams<T extends object>(params: T): Partial<T> {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value != null)) as Partial<T>;
}
