import { getCurrentVersion, STORAGE_VERSION } from './shared';
export async function checkVersion() {
  return (await getCurrentVersion()) === STORAGE_VERSION;
}
