import { BrowserStorage } from '../../../background/webapis/storage';
export const STORAGE_VERSION = 0.5;
export const getCurrentVersion = () => BrowserStorage.get<number>('version');
export const checkExisingData = async () => Boolean(await BrowserStorage.get('currentUser'));
export async function eraseAndUpdateToLatestVersion() { await BrowserStorage.clear(); await BrowserStorage.set('version', STORAGE_VERSION); }
