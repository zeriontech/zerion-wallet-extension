import browser from 'webextension-polyfill';
import { PORT_NAMES } from '../portNames';
export class BackgroundScriptUpdateHandler {
  constructor(
    private options: {
      onActivate(): void;
      onDisconnect?(): void;
      onFailedHandshake?(): void;
      portName?: string;
      performHandshake?: boolean;
    },
  ) {
    browser.runtime.onMessage.addListener((message) => {
      if (message?.event === 'background-initialized') options.onActivate();
    });
  }
  keepAlive() {
    const port = browser.runtime.connect({ name: this.options.portName || PORT_NAMES.handshake });
    port.onDisconnect.addListener(() => {
      this.options.onDisconnect?.();
      this.keepAlive();
    });
    if (this.options.performHandshake !== false) {
      const syn = crypto.getRandomValues(new Uint32Array(1))[0];
      const listener = (response: { ack?: number }) => {
        port.onMessage.removeListener(listener);
        if (response.ack !== syn + 1) this.options.onFailedHandshake?.();
      };
      port.onMessage.addListener(listener);
      port.postMessage({ syn });
    }
  }
}
