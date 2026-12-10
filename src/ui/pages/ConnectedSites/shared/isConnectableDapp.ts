export function isConnectableDapp(url: URL) {
  if (url.protocol === 'https:') return true;
  return url.protocol === 'http:' && ['localhost', '0.0.0.0', '127.0.0.1'].includes(url.hostname);
}
