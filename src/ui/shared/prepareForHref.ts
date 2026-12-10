export function prepareForHref(value: string | URL) {
  const url = value instanceof URL ? value : new URL(value);
  return /^https?:$/.test(url.protocol) ? url : null;
}
