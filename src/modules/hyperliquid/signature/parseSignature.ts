import type { HyperliquidSignature } from '../actions/types';
export function parseSignatureHex(value: string): HyperliquidSignature {
  if (!value.startsWith('0x') || value.length !== 132) throw new Error('Invalid signature hex');
  const hex = value.slice(2),
    v = Number.parseInt(hex.slice(128), 16);
  if (Number.isNaN(v)) throw new Error('Invalid signature v');
  return { r: `0x${hex.slice(0, 64)}`, s: `0x${hex.slice(64, 128)}`, v };
}
