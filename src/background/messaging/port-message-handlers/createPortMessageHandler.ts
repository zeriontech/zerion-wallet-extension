import type { RuntimePort } from '../../webapis/RuntimePort';
import type { PortMessageHandler } from '../PortRegistry';
import { getPortContext } from '../getPortContext';
import { mapRPCMessageToController } from '../mapRPCMessageToController';
export function createPortMessageHandler<T>({ controller, check }: { controller: T; check: (port: RuntimePort) => boolean }): PortMessageHandler {
  return (port, message) => { if (!check(port)) return; mapRPCMessageToController(port, message, controller, getPortContext(port)); return true; };
}
