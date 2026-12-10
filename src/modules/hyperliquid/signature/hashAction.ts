import { ethers } from 'ethers';
import type { ExchangeAction } from '../actions/types';
const u64 = (number: number) => {
  const bytes = new Uint8Array(8);
  let value = BigInt(number);
  for (let i = 7; i >= 0; i--) {
    bytes[i] = Number(value & 255n);
    value >>= 8n;
  }
  return bytes;
};
export async function hashAction({
  action,
  nonce,
  expiresAfter,
}: {
  action: ExchangeAction;
  nonce: number;
  expiresAfter?: number;
}): Promise<string> {
  const { encode } = await import('@msgpack/msgpack'),
    encoded = encode(action as unknown as Record<string, unknown>),
    extra = expiresAfter == null ? 1 : 10,
    bytes = new Uint8Array(encoded.length + 8 + extra);
  bytes.set(encoded);
  bytes.set(u64(nonce), encoded.length);
  if (expiresAfter != null) bytes.set(u64(expiresAfter), encoded.length + 10);
  return ethers.keccak256(bytes);
}
