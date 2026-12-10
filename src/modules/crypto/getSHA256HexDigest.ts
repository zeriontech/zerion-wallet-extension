import { utf8ToUint8Array } from './convert';

export async function getSHA256HexDigest(message: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', utf8ToUint8Array(message));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
