import { uint8ArrayToBase64 } from './convert';

export function getRandomUint8Array(length = 32) {
  return globalThis.crypto.getRandomValues(new Uint8Array(length));
}
export const getRandomBase64 = (length = 32) => uint8ArrayToBase64(getRandomUint8Array(length));
