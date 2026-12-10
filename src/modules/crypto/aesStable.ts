import { arrayBufferToBase64, arrayBufferToUtf8, base64ToArrayBuffer, utf8ToUint8Array } from './convert';
import type { StableEncrypted } from './types';

const iv = () => new Uint8Array(12);
export async function stableEncrypt<T>(key: CryptoKey, value: T): Promise<string> {
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv() },
    key,
    utf8ToUint8Array(JSON.stringify(value)),
  );
  return JSON.stringify({ data: arrayBufferToBase64(data), version: 1 });
}
export async function stableDecryptObject<T>(key: CryptoKey, value: StableEncrypted): Promise<T> {
  const data = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv() },
    key,
    base64ToArrayBuffer(value.data),
  );
  return JSON.parse(arrayBufferToUtf8(data)) as T;
}
export const stableDecrypt = <T>(key: CryptoKey, json: string) =>
  stableDecryptObject<T>(key, JSON.parse(json) as StableEncrypted);
