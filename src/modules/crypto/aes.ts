import {
  arrayBufferToBase64,
  base64ToArrayBuffer,
  base64ToUint8Array,
  uint8ArrayToUtf8,
  utf8ToUint8Array,
} from './convert';
import { createCryptoKey, createSalt } from './key';
import { getRandomUint8Array } from './random';
import type { Encrypted } from './types';

export async function encrypt<T>(password: string, value: T, salt = createSalt()): Promise<string> {
  const iv = getRandomUint8Array(16);
  const key = await createCryptoKey(password, salt);
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    utf8ToUint8Array(JSON.stringify(value)),
  );
  return JSON.stringify({ data: arrayBufferToBase64(data), iv: arrayBufferToBase64(iv), salt, version: 1 });
}

export async function decryptObject<T>(password: string, value: Encrypted): Promise<T> {
  const key = await createCryptoKey(password, value.salt);
  const data = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToArrayBuffer(value.iv) },
    key,
    base64ToUint8Array(value.data),
  );
  return JSON.parse(uint8ArrayToUtf8(new Uint8Array(data))) as T;
}
export const decrypt = <T>(password: string, json: string) =>
  decryptObject<T>(password, JSON.parse(json) as Encrypted);
