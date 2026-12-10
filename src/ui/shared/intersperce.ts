export function intersperce<T>(
  items: (T | null | undefined)[],
  joiner: (key: number, index: number) => T,
): T[] {
  const result: T[] = [];
  for (const item of items)
    if (item != null) {
      const index = Math.ceil(result.length / 2);
      if (result.length) result.push(joiner(-index, index));
      result.push(item);
    }
  return result;
}
