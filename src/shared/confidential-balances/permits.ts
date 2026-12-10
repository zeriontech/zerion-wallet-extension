import type { StoredPermit } from '../types/ConfidentialPermit';

export type SignedPermit = Pick<StoredPermit, 'address' | 'contracts' | 'expireAt' | 'signature'>;
export type Permit = Pick<StoredPermit, 'contracts' | 'expireAt' | 'chain'>;
export const PERMIT_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_PERMITS_PER_REQUEST = 10;
export function isPermitValid(permit: StoredPermit, now = Date.now()) {
  const expiry = Date.parse(permit.expireAt);
  return Math.min(Number.isNaN(expiry) ? Infinity : expiry, permit.signedAt + PERMIT_LIFETIME_MS) > now;
}
export const toStoredPermit = (address: string, permit: Permit, signature: string, signedAt = Date.now()): StoredPermit => ({ address, ...permit, signature, signedAt });
export const toSignedPermit = ({ address, contracts, expireAt, signature }: StoredPermit): SignedPermit => ({ address, contracts, expireAt, signature });
export const getValidPermits = (permits: StoredPermit[] | null | undefined, now = Date.now()) => permits?.filter((permit) => isPermitValid(permit, now)) || [];
export function collectPermitsForRequest(lists: (StoredPermit[] | null | undefined)[], now = Date.now()) {
  return lists.flatMap((list) => getValidPermits(list, now)).slice(0, MAX_PERMITS_PER_REQUEST).map(toSignedPermit);
}
export const getPermitsFingerprint = (permits: SignedPermit[] | null | undefined) => permits?.length ? permits.map(({ signature }) => signature.slice(-16)).join(',') : null;
