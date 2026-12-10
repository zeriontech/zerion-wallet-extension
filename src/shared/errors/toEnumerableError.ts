export function toEnumerableError(value: Error) {
  const result: Record<string, unknown> = { name: value.name, message: value.message };
  for (const key of Object.getOwnPropertyNames(value))
    result[key] = (value as unknown as Record<string, unknown>)[key];
  return result;
}
