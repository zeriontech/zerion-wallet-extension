import { PortMessageChannel } from 'src/shared/PortMessageChannel';
import { PORT_NAMES } from 'src/shared/portNames';
import { UserRejected } from 'src/shared/errors/errors';
import { urlContext } from 'src/shared/UrlContext';
import { navigateProgrammatically } from './routing/helpers';

export const walletPort = new PortMessageChannel({ name: PORT_NAMES.wallet });
export const httpConnectionPort = new PortMessageChannel({ name: PORT_NAMES.httpConnectionUi });
export const accountPublicRPCPort = new PortMessageChannel({ name: PORT_NAMES.accountPublicRPC });
export const dnaServicePort = new PortMessageChannel({ name: PORT_NAMES.dnaService });
export const sessionCacheService = new PortMessageChannel({ name: PORT_NAMES.sessionCacheService });

class WindowPort extends PortMessageChannel {
  private restore() { if (urlContext.windowType === 'sidepanel') navigateProgrammatically({ pathname: '/' }); }
  confirm<T>(windowId: string, result: T) {
    try { return this.request('resolve', [{ windowId, result }]); } finally { this.restore(); }
  }
  reject(windowId: string) {
    try { return this.request('reject', [{ windowId, error: new UserRejected() }]); } finally { this.restore(); }
  }
}
export const windowPort = new WindowPort({ name: PORT_NAMES.window });
export function initialize() { [walletPort, httpConnectionPort, accountPublicRPCPort, windowPort, dnaServicePort, sessionCacheService].forEach((port) => port.initialize()); }
