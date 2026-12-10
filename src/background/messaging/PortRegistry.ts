import type { RuntimePort } from '../webapis/RuntimePort';
export type PortMessageHandler = (port: RuntimePort, msg: unknown) => void | boolean;
export class PortRegistry {
  private ports: RuntimePort[] = [];
  private handlers: PortMessageHandler[] = [];
  private disconnect = new Set<(port: RuntimePort) => void>();
  listener = (msg: unknown, port: RuntimePort) => { for (const handler of this.handlers) if (handler(port, msg)) break; };
  addListener(event: 'disconnect', listener: (port: RuntimePort) => void) {
    if (event !== 'disconnect') throw new Error('Unsupported event');
    this.disconnect.add(listener);
    return () => this.disconnect.delete(listener);
  }
  register(port: RuntimePort) {
    if (!this.ports.includes(port)) this.ports.push(port);
    port.onMessage.addListener(this.listener);
    const cleanup = () => { port.onMessage.removeListener(this.listener); this.disconnect.forEach((fn) => fn(port)); this.unregister(port); port.onDisconnect.removeListener(cleanup); };
    port.onDisconnect.addListener(cleanup);
  }
  unregister(port: RuntimePort) { this.ports = this.ports.filter((item) => item !== port); }
  getActivePorts() { return this.ports; }
  addMessageHandler(handler: PortMessageHandler) { this.handlers.push(handler); }
  postMessage<T>({ portName, message }: { portName: string; message: T }) { this.ports.find(({ name }) => name === portName)?.postMessage(message); }
}
