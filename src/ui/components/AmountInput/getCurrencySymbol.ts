const symbols = new Map<string, string>();

export function getCurrencySymbol(currency: string): string {
  const key = currency.toLowerCase();
  const known = symbols.get(key);
  if (known) return known;
  let value = currency;
  try {
    value = new Intl.NumberFormat('en', { style: 'currency', currency })
      .formatToParts(0)
      .find(({ type }) => type === 'currency')?.value ?? currency;
  } catch {}
  symbols.set(key, value);
  return value;
}
