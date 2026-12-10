export function omit<T extends object, K extends PropertyKey>(object: T, keys: readonly K[]) {
  const result = { ...object } as Omit<T, K>;
  for (const key of keys) delete (result as Record<PropertyKey, unknown>)[key];
  return result;
}
