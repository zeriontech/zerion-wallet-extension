const handlers = new Map<string, (...args: unknown[]) => unknown>();
export const walletPort = {
  state: { chainId: '0x89' as string | null },
  setHandler(method: string, handler: (...args: unknown[]) => unknown) {
    handlers.set(method, handler);
  },
  async request(method: string, ...args: unknown[]) {
    const handler = handlers.get(method);
    if (handler) return handler(...args);
    if (method === 'getNoBackupCount') return 3;
    if (method === 'getCurrentAddress') return process.env.TEST_WALLET_ADDRESS;
    if (method === 'signAndSendTransaction') return { hash: '0x12345' };
    throw new Error(`Mock method not implemented: ${method}`);
  },
};
const emptyPort = {
  async request() {
    return null;
  },
};
export const accountPublicRPCPort = emptyPort;
export const sessionCacheService = emptyPort;
export const dnaServicePort = emptyPort;
export const httpConnectionPort = emptyPort;
export const windowPort = {
  confirm(_windowId: number, ..._args: unknown[]) {},
  reject(_windowId: number) {},
};
if (typeof window !== 'undefined')
  Object.assign(window, { walletPort, accountPublicRPCPort, windowPort });
