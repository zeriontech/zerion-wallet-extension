import { base64ToUint8Array, utf8ToUint8Array } from './convert';
import { getRandomBase64 } from './random';

export const createSalt = () => getRandomBase64(32);
export async function createCryptoKey(password: string, salt: string): Promise<CryptoKey> {
  const master = await crypto.subtle.importKey(
    'raw',
    utf8ToUint8Array(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: 350000, salt: base64ToUint8Array(salt) },
    master,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt'],
  );
}
