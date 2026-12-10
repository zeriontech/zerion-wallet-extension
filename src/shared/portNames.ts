import browser from 'webextension-polyfill';
const prefix = browser.runtime.id;
export const PORT_NAMES = { wallet: `${prefix}/wallet`, ethereum: `${prefix}/ethereum`, httpConnectionUi: `${prefix}/http-connection-ui`, accountPublicRPC: 'accountPublicRPC', dnaService: 'dnaService', sessionCacheService: 'sessionCacheService', window: 'window', handshake: 'handshake', contentScriptKeepAlive: 'content-script/keepAlive' } as const;
