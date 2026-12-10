import type { SignedPermit } from '../requests/wallet-prepare-permits';
export const CONFIDENTIAL_PERMITS_HEADER = 'Zerion-Confidential-Permits';
export function encodeConfidentialPermitsHeader(permits: SignedPermit[]): string {
  const bytes = new TextEncoder().encode(JSON.stringify(permits));
  let value = ''; for (const byte of bytes) value += String.fromCharCode(byte);
  return btoa(value).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
export const getConfidentialPermitsHeaders = (permits: SignedPermit[] | undefined): Record<string, string> => permits?.length ? { [CONFIDENTIAL_PERMITS_HEADER]: encodeConfidentialPermitsHeader(permits) } : {};
