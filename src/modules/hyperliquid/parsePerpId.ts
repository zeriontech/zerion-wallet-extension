export interface ParsedPerpId {
  coin: string;
  dexIdentifier?: string;
}
export function parsePerpId(raw: string): ParsedPerpId {
  const split = raw.indexOf(':');
  return split < 0 ? { coin: raw } : { coin: raw, dexIdentifier: raw.slice(0, split) };
}
export const getPerpDisplayName = (coin: string) =>
  coin.includes(':') ? coin.slice(coin.indexOf(':') + 1) : coin;
export const stringifyPerpId = (parsed: ParsedPerpId) => parsed.coin;
