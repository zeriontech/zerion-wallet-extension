export class EthereumEventsBroadcaster {
  constructor(private ports: { getActivePorts(): { postMessage(value: unknown): void }[] }) {}
  emit(event: string, ...args: unknown[]) { this.ports.getActivePorts().forEach((port) => port.postMessage({ event, args })); }
  dispose() {}
}
