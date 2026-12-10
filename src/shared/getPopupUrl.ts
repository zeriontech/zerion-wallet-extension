import browser from 'webextension-polyfill';
function manifestPage(type: 'popup' | 'sidepanel') { const manifest = browser.runtime.getManifest() as browser.Manifest.ManifestBase & { side_panel?: { default_path?: string } }; const path = type === 'popup' ? manifest.action?.default_popup : manifest.side_panel?.default_path; if (!path) throw new Error(`${type === 'popup' ? 'popupUrl' : 'sidepanelUrl'} not found`); return new URL(browser.runtime.getURL(path)); }
export const getPopupUrl = () => manifestPage('popup');
export const getSidepanelUrl = () => manifestPage('sidepanel');
