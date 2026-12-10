export function detectBrowser(value: string) {
  const match = value.match(/(Firefox|Chrome|Safari)\/([\w.]+)/);
  return match
    ? { browser: match[1], version: match[2] }
    : { browser: 'unknown', version: 'unknown' };
}
