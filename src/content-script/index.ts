import 'src/shared/polyfills';
import {
  isJsonRpcPayload,
  isJsonRpcRequest,
  isJsonRpcResponse,
} from '@walletconnect/jsonrpc-utils';
import { BackgroundScriptUpdateHandler } from 'src/shared/core/BackgroundScriptUpdateHandler';
import { PORT_NAMES } from 'src/shared/portNames';
import { PortMessageChannel } from 'src/shared/PortMessageChannel';
import { initializeInDappNotifications } from './in-dapp-notifications';
import { initializeHyperliquidSite } from './in-dapp-notifications/hyperliquidSite';
import { setChannelIdInDom } from './walletChannelId.content-script';

const walletChannelId = setChannelIdInDom();
const broadcastChannel = new BroadcastChannel(walletChannelId);

const port = new PortMessageChannel({
  name: PORT_NAMES.ethereum,
});
port.initialize();

function messageHandler(msg: unknown) {
  if (isJsonRpcPayload(msg) && isJsonRpcResponse(msg)) {
    broadcastChannel.postMessage(msg);
  } else if (
    msg != null &&
    typeof msg === 'object' &&
    ((msg as { type?: string }).type === 'ethereumEvent' ||
      (msg as { type?: string }).type === 'walletEvent')
  ) {
    broadcastChannel.postMessage(msg);
  } else {
    console.log('ignored message'); // eslint-disable-line no-console
  }
}

port.emitter.on('message', messageHandler);

new BackgroundScriptUpdateHandler({
  portName: PORT_NAMES.contentScriptKeepAlive,
  performHandshake: false,
  onActivate: () => {
    // content-scripts may hear this event when the background service worker
    // is re-activated, meaning we need to establish new port connections
    port.initialize();
  },
}).keepAlive();

broadcastChannel.addEventListener('message', async (event) => {
  const { data } = event;
  if (isJsonRpcRequest(data)) {
    try {
      await port.request(data.method, data.params, data.id);
    } catch (error) {
      if (error instanceof Error && error.message === 'Extension context invalidated.') {
        /**
         * It might be possible to re-execute this content-script after extension
         * has been invalidated (e.g. reinstalled), see:
         *
         * Explanation: https://stackoverflow.com/a/11598753/3523645
         * Code example: https://stackoverflow.com/a/55336841/3523645
         *
         * But because we're modifying the DOM (injecting window.ethereum global),
         * dapps might still reference the old object. I am not sure this is a problem,
         * because the BroadcastChannel should still work, but I did not test this :)
         * So for now, I'm just refreshing the page to access the updated browser.runtime
         */
        window.location.reload();
      } else {
        throw error;
      }
    }
  } else {
    console.log('not a JsonRpcRequest'); // eslint-disable-line no-console
  }
});

initializeInDappNotifications();
initializeHyperliquidSite({
  onAccountsChanged: (listener) => {
    port.emitter.on('message', (msg) => {
      const event = msg as { type?: string; event?: string; value?: string[] } | null;
      if (event?.type === 'ethereumEvent' && event.event === 'accountsChanged') {
        listener(event.value ?? []);
      }
    });
  },
});
