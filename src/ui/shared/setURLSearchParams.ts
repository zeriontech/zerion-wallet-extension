export function setURLSearchParams(params: URLSearchParams, values: Record<string, string>) {
  const next = new URLSearchParams(params);
  Object.entries(values).forEach(([key, value]) => next.set(key, value));
  return next;
}
