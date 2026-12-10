import { BrowserStorage } from '../../../background/webapis/storage';
import { STORAGE_VERSION, getCurrentVersion } from './shared';
export async function prepareStorage() {
  if ((await getCurrentVersion()) !== STORAGE_VERSION)
    await BrowserStorage.set('version', STORAGE_VERSION);
}
