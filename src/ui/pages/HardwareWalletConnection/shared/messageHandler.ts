import { createNanoEvents } from 'nanoevents';
import type { RpcRequest } from 'src/shared/custom-rpc';
import { isRpcResponse, isRpcResult } from 'src/shared/custom-rpc';

class MessageHandler {
  emitter = createNanoEvents<{
    message: (value: unknown) => void;
    postMessage: (request: RpcRequest) => void;
  }>();

  constructor() {
    window.addEventListener('message', this.handleMessage);
  }

  handleMessage = (event: MessageEvent) => {
    this.emitter.emit('message', event.data);
  };

  destroy() {
    window.removeEventListener('message', this.handleMessage);
  }

  request<T>(request: RpcRequest, destination: Window): Promise<T> {
    destination.postMessage(request, '*');
    return new Promise<T>((resolve, reject) => {
      const unsubscribe = this.emitter.on('message', (response) => {
        if (!isRpcResponse(response) || response.id !== request.id) return;
        unsubscribe();
        if (isRpcResult<T>(response)) resolve(response.result);
        else reject(response.error);
      });
    });
  }
}

export const hardwareMessageHandler = new MessageHandler();
