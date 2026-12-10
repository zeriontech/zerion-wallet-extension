import browser from 'webextension-polyfill';
import { INTERNAL_ORIGIN } from 'src/background/constants';
import { setUrlContext } from 'src/shared/setUrlContext';
import { ZerionAPI } from '../zerion-api/zerion-api.background';

export type DappSecurityStatus = 'loading' | 'phishing' | 'ok' | 'unknown' | 'error';

interface SecurityClient {
  securityCheckUrl(input: { url: string }): Promise<{
    data?: { flags: { isMalicious: boolean } };
  }>;
}

class PhishingDefence {
  private readonly allowed = new Set<string>();
  private readonly statuses = new Map<string, DappSecurityStatus>();
  apiClient: SecurityClient;

  constructor(apiClient: SecurityClient) {
    this.apiClient = apiClient;
  }

  private origin(value: string) {
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:' ? url.origin : null;
    } catch {
      return null;
    }
  }

  async blockOriginWithWarning(origin: string) {
    for (const tab of await browser.tabs.query({})) {
      if (!tab.url || this.origin(tab.url) !== origin) continue;
      const popup = browser.runtime.getManifest().action?.default_popup;
      if (!popup) return;
      const target = new URL(browser.runtime.getURL(popup));
      target.hash = `/phishing-warning?url=${origin}`;
      setUrlContext(target.searchParams, { windowType: 'tab' });
      void browser.tabs.update(tab.id, { url: target.toString() });
    }
  }

  async ignoreDappSecurityWarning(url: string) {
    const origin = this.origin(url);
    if (origin) this.allowed.add(origin);
  }

  async checkDapp(url?: string | null): Promise<{
    status: DappSecurityStatus;
    isWhitelisted: boolean;
  }> {
    if (url === INTERNAL_ORIGIN) return { status: 'ok', isWhitelisted: false };
    const origin = url ? this.origin(url) : null;
    if (!origin || !url) return { status: 'unknown', isWhitelisted: false };
    const isWhitelisted = this.allowed.has(origin);
    if (isWhitelisted) {
      return { status: this.statuses.get(origin) ?? 'unknown', isWhitelisted };
    }
    this.statuses.set(origin, 'loading');
    try {
      const response = await this.apiClient.securityCheckUrl({ url });
      const status = response.data?.flags.isMalicious ? 'phishing' : 'ok';
      this.statuses.set(origin, status);
      return { status, isWhitelisted };
    } catch {
      this.statuses.set(origin, 'error');
      return { status: 'error', isWhitelisted };
    }
  }

  async getDappSecurityStatus(url?: string | null): Promise<{
    status: DappSecurityStatus;
    isWhitelisted: boolean;
  }> {
    if (url === INTERNAL_ORIGIN) return { status: 'ok', isWhitelisted: false };
    const origin = url ? this.origin(url) : null;
    if (origin && this.statuses.get(origin) === 'error') await this.checkDapp(url);
    return {
      status: origin ? this.statuses.get(origin) ?? 'unknown' : 'unknown',
      isWhitelisted: origin ? this.allowed.has(origin) : false,
    };
  }
}

export const phishingDefenceService = new PhishingDefence(
  ZerionAPI as typeof ZerionAPI & SecurityClient,
);
