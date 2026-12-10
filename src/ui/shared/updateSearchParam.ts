export function updateSearchParam(key: string, value: string) {
  return (previous: URLSearchParams) => {
    const next = new URLSearchParams(previous);
    next.set(key, value);
    return next;
  };
}
