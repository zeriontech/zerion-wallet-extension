import { utf8ToUint8Array } from './convert';

export async function deriveEncryptionKeyFromPRF(prfOutput: ArrayBuffer, salt: string) {
  const key = await crypto.subtle.importKey('raw', prfOutput, 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: utf8ToUint8Array(salt),
      info: utf8ToUint8Array('zerion-passkey-v1'),
    },
    key,
    256,
  );
  return Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
