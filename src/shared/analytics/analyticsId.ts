import { BrowserStorage } from '../../background/webapis/storage';
export const analyticsIdKey = 'z-user-id';
let pending: Promise<string> | null = null;
export async function getAnalyticsId() { const saved = await BrowserStorage.get<string>(analyticsIdKey); if (saved) return saved; if (!pending) pending = new Promise((resolve) => { const timer = setInterval(async () => { const id = await BrowserStorage.get<string>(analyticsIdKey); if (id) { clearInterval(timer); resolve(id); } }, 50); }); return pending; }
export const waitForAnalyticsIdSet = getAnalyticsId;
