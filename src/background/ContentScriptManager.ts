import browser from 'webextension-polyfill';
import { globalPreferences, type State } from './Wallet/GlobalPreferences';
import { getProviderInjectionMatches } from './getProviderInjectionMatches';

export class ContentScriptManager {
  static ALARM_NAME = 'provider-injection';
  private providerInjection: State['providerInjection'];
  static handleAlarm(_alarm: browser.Alarms.Alarm) {}
  removeExpiredRecords() { return this; }
  activate() { void this.handleChange(); globalPreferences.on('change', () => void this.handleChange()); }
  async setAndDiscardAlarms() {}
  async handleChange() { const { providerInjection } = await globalPreferences.getPreferences(); if (providerInjection !== this.providerInjection) { this.providerInjection = providerInjection; await this.update(); } }
  async update() {
    try { await chrome.scripting.unregisterContentScripts({ ids: ['zerion-extension-content-script'] }); } catch { console.warn('Could not unregister content script'); }
    const matches = this.getMatches();
    if (!matches) return;
    const resource = browser.runtime.getManifest().web_accessible_resources?.[0];
    if (!resource || typeof resource === 'string') throw new Error('Missing manifest field: web_accessible_resources');
    await chrome.scripting.registerContentScripts([{ id: 'zerion-extension-content-script', allFrames: true, js: resource.resources, excludeMatches: this.getExcludeMatches(), matches, world: 'MAIN', runAt: 'document_start' }]);
  }
  getMatches() { return getProviderInjectionMatches(this.providerInjection?.['<all_urls>'], Date.now()); }
  getExcludeMatches() { if (!this.providerInjection) return undefined; const now = Date.now(); return Object.entries(this.providerInjection).flatMap(([origin, value]) => { if (origin === '<all_urls>' || !value || value.expires != null && value.expires < now) return []; const url = new URL(origin); url.pathname = '/*'; return [url.href]; }); }
}
