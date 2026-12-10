import browser from 'webextension-polyfill';

const storageClass = (area: browser.Storage.StorageArea) => class {
  static async get<T>(key: string) { return (await area.get(key))[key] as T | undefined; }
  static async set(key: string, value: unknown) { await area.set({ [key]: value }); }
  static async remove(key: string) { await area.remove(key); }
  static async clear() { await area.clear(); }
};
export class BrowserStorage extends storageClass(browser.storage.local) {}
export class SessionStorage extends storageClass(browser.storage.session) {}
export async function clearStorageArtefacts() {}
