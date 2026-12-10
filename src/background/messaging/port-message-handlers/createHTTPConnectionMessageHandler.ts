import { isRpcRequestWithContext, requestWithContextToRpcRequest } from '../../../shared/custom-rpc';
import { isWhitelistedForZerionRpc } from '../../../shared/dapps/zerion-rpc-whitelist';
import { normalizeChainId } from '../../../shared/normalizeChainId';
import { PORT_NAMES } from '../../../shared/portNames';
import { getPortContext } from '../getPortContext';
import { HttpConnection } from '../HttpConnection';
import type { PortMessageHandler } from '../PortRegistry';
export function createHttpConnectionMessageHandler(getWallet: () => any): PortMessageHandler {
  return (port, message: any) => {
    const context = getPortContext(port);
    if (port.name === PORT_NAMES.ethereum && message?.jsonrpc === '2.0' && message.method) {
      const wallet = getWallet();
      void wallet.publicEthereumController.eth_chainId({ context, id: message.id }).then((id: string) => wallet.getRpcUrlByChainId({ chainId: normalizeChainId(id), type: isWhitelistedForZerionRpc(context.origin) ? 'internal' : 'public' })).then((url: string) => new HttpConnection({ url }).send(message)).then((result) => port.postMessage(result));
      return true;
    }
    if (port.name === PORT_NAMES.httpConnectionUi && isRpcRequestWithContext(message)) {
      const request = requestWithContextToRpcRequest(message); const chainId = normalizeChainId(message.params.context.chainId);
      void getWallet().getRpcUrlByChainId({ chainId, type: 'public' }).then((url: string) => new HttpConnection({ url }).send(request)).then((result: unknown) => port.postMessage(result));
      return true;
    }
  };
}
