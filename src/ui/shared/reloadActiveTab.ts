import browser from 'webextension-polyfill';
import { getActiveTabOrigin } from './requests/getActiveTabOrigin';
export async function reloadActiveTab() { const active = await getActiveTabOrigin(); if (active?.tab.id) await browser.tabs.reload(active.tab.id); }
export async function reloadTabsByOrigin({ origin }: { origin: string }) { const pattern = new URL(origin); pattern.pathname = '/*'; pattern.search = ''; pattern.hash = ''; const tabs = await browser.tabs.query({ url: pattern.href }); await Promise.all(tabs.filter((tab) => tab.id).map((tab) => browser.tabs.reload(tab.id))); }
