import { onIdle } from '../onIdle';
import { detectBrowser } from '../../modules/detect-browser';

export function sendToMetabase<E extends string, T extends { request_name: E }>(event: E, params: T) {
  console.group(`Metabase: ${params.request_name}`);
  console.table(params);
  console.groupEnd();
  if (process.env.NODE_ENV !== 'development') onIdle(() => { void fetch(`https://event-collector.zerion.io/${event}/`, { method: 'POST', body: JSON.stringify(params), headers: { 'content-type': 'application/json' } }); });
}
export function createParams<T extends { request_name: string }>(data: T) {
  const detected = detectBrowser(navigator.userAgent);
  return { platform: null, os_version: `${detected.browser} ${detected.version}`, browser_info: navigator.userAgent, api_client_name: 'Zerion Extension', origin: location.origin, timestamp: new Date().toISOString(), wallet_provider: 'Zerion Wallet', app_version: process.env.VERSION, ...data };
}
