import { SessionStorage } from 'src/background/webapis/storage';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { StoredPermit } from 'src/shared/types/ConfidentialPermit';

export const confidentialPermitsSessionKey = 'confidentialPermits';
export type PermitsByAddress = Record<string, StoredPermit[]>;

export async function readSessionPermits(): Promise<PermitsByAddress> {
  return await SessionStorage.get<PermitsByAddress>(confidentialPermitsSessionKey) ?? {};
}
export async function writeSessionPermits(address: string, permits: StoredPermit[]) {
  const state = await readSessionPermits();
  const key = normalizeAddress(address);
  if (permits.length) state[key] = permits;
  else delete state[key];
  await SessionStorage.set(confidentialPermitsSessionKey, state);
}
export async function removeSessionPermits(addresses: string | string[]) {
  const state = await readSessionPermits();
  let changed = false;
  for (const address of typeof addresses === 'string' ? [addresses] : addresses) {
    const key = normalizeAddress(address);
    if (key in state) { delete state[key]; changed = true; }
  }
  if (changed) await SessionStorage.set(confidentialPermitsSessionKey, state);
}
export function clearSessionPermits() {
  return SessionStorage.remove(confidentialPermitsSessionKey);
}
