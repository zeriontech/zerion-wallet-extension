import browser from 'webextension-polyfill';
import type { UrlContext } from 'src/shared/types/UrlContext';
import { setUrlContext } from 'src/shared/setUrlContext';
export async function openUrl(url: URL, params?: Partial<UrlContext>) {
  if (params) setUrlContext(url.searchParams, params);
  const [active] = await browser.tabs.query({ active: true, lastFocusedWindow: true });
  return browser.tabs.create({ url: url.toString(), index: active ? active.index + 1 : undefined });
}
export function openHref(event: React.MouseEvent, params?: Partial<UrlContext>) {
  event.preventDefault();
  const href = event.currentTarget.getAttributeNode('href');
  if (href) void openUrl(new URL(href.value, href.baseURI), params);
}
export function openHrefInTabView(event: React.MouseEvent) { openHref(event, { windowType: 'tab', windowLayout: 'page' }); }
