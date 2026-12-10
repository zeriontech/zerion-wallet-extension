const round = (value: number, decimals: number) =>
  Math.round(value * 10 ** decimals) / 10 ** decimals;
export function formatOrderPrice(price: number, szDecimals: number): number {
  const integer = Math.round(price);
  if (Math.abs(price - integer) < 1e-10) return integer;
  const magnitude = Math.floor(Math.log10(Math.abs(price)));
  return round(round(price, 4 - magnitude), Math.max(0, 6 - szDecimals));
}
export const formatOrderSize = (size: number, szDecimals: number) => round(size, szDecimals);
