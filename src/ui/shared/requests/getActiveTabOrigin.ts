import browser from 'webextension-polyfill';
export async function getActiveTabOrigin() {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const tab = tabs.find((entry) => entry.url);
  if (!tab?.url) return null;
  const url = new URL(tab.url);
  return { url, tabOrigin: url.origin, tab };
}
