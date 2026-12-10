import React from 'react';
import { createNanoEvents } from 'nanoevents';
import { nanoid } from 'nanoid';
import {
  checkDevice,
  parseLedgerError,
  personalSign,
  signSolanaTransaction,
  signTransaction,
  signTypedData_v4,
  solanaSignMessage,
  transports,
  type TransportIdentifier,
  type UserInteractionRequested,
  unsubscribeCheckDeviceListeners,
} from '@zeriontech/hardware-wallet-connection';
import { Transaction } from '@solana/web3.js';
import { isRpcRequest, isRpcResponse, isRpcResult, type RpcRequest } from 'src/shared/custom-rpc';
import { solFromBase64, solToBase64 } from 'src/modules/solana/transactions/create';
import { uint8ArrayToBase64 } from 'src/modules/crypto';
import { toUtf8String } from 'src/modules/ethereum/message-signing/toUtf8String';
import {
  assertPersonalSignParams,
  assertSignSolanaTransactionParams,
  assertSignTransactionParams,
  assertSignTypedData_v4Params,
} from './helpers';

type HardwareRequest = Omit<RpcRequest, 'id'> & {
  id?: string;
  transport?: TransportIdentifier;
  sessionId?: string;
};
type Interaction = (type: UserInteractionRequested) => void;

async function connectedSession(transport: TransportIdentifier) {
  return Promise.race([
    new Promise<null>((resolve) =>
      setTimeout(() => {
        unsubscribeCheckDeviceListeners();
        resolve(null);
      }, 500),
    ),
    checkDevice({ transportIdentifier: transport })
      .then(({ sessionId }) => sessionId)
      .catch(() => {
        unsubscribeCheckDeviceListeners();
        return null;
      }),
  ]);
}

export class DeviceController {
  private emitter = createNanoEvents<{ message: (value: unknown) => void }>();
  private cancelRequest?: () => void;
  private lastRequestId: string | null = null;
  private onNotConnected?: (request: HardwareRequest) => void;
  private onInteractionRequested?: Interaction;
  private onError?: (error: unknown) => void;

  static signTransaction =
    (value: unknown) => (sessionId: string, onInteractionRequested?: Interaction) => {
      assertSignTransactionParams(value);
      return signTransaction(
        { derivationPath: value.derivationPath, rawTransaction: value.transaction },
        { sessionId, onInteractionRequested },
      );
    };
  static personalSign =
    (value: unknown) => (sessionId: string, onInteractionRequested?: Interaction) => {
      assertPersonalSignParams(value);
      return personalSign(
        { derivationPath: value.derivationPath, message: toUtf8String(value.message) },
        { sessionId, onInteractionRequested },
      );
    };
  static signTypedData_v4 =
    (value: unknown) => (sessionId: string, onInteractionRequested?: Interaction) => {
      assertSignTypedData_v4Params(value);
      return signTypedData_v4(
        { derivationPath: value.derivationPath, rawTypedData: value.typedData },
        { sessionId, onInteractionRequested },
      );
    };
  static solana_signMessage =
    (value: unknown) => (sessionId: string, onInteractionRequested?: Interaction) => {
      assertPersonalSignParams(value);
      return solanaSignMessage(
        { derivationPath: value.derivationPath, message: toUtf8String(value.message) },
        { sessionId, onInteractionRequested },
      );
    };
  static solana_signTransaction =
    (value: unknown) => (sessionId: string, onInteractionRequested?: Interaction) => {
      assertSignSolanaTransactionParams(value);
      const transaction = solFromBase64(value.transaction);
      const bytes =
        transaction instanceof Transaction
          ? transaction.serializeMessage()
          : transaction.message.serialize();
      const operation = signSolanaTransaction(
        { derivationPath: value.derivationPath, transaction: uint8ArrayToBase64(bytes) },
        { sessionId, onInteractionRequested },
      );
      return {
        cancel: operation.cancel,
        promise: operation.promise.then(({ signature }) => {
          if (transaction instanceof Transaction)
            transaction.signatures = [
              { publicKey: transaction.feePayer!, signature: Buffer.from(signature) },
            ];
          else transaction.signatures[0] = signature;
          return solToBase64(transaction);
        }),
      };
    };

  listener = async (event: MessageEvent) => {
    if (!isRpcRequest(event.data)) {
      this.emitter.emit('message', event.data);
      return;
    }
    const request = event.data as HardwareRequest;
    const method = request.method as
      | 'signTransaction'
      | 'personalSign'
      | 'signTypedData_v4'
      | 'solana_signMessage'
      | 'solana_signTransaction';
    const action = DeviceController[method] as unknown as
      | undefined
      | ((
          params: unknown,
        ) => (
          sessionId: string,
          onInteractionRequested?: Interaction,
        ) => { promise: Promise<unknown>; cancel: () => void });
    if (typeof action !== 'function') {
      this.emitter.emit('message', event.data);
      return;
    }
    this.lastRequestId = request.id ?? null;
    try {
      let sessionId = request.sessionId;
      if (!sessionId)
        sessionId = (await connectedSession(request.transport ?? transports.hid)) ?? undefined;
      if (!sessionId) {
        this.onNotConnected?.(request);
        return;
      }
      const task = action(request.params)(sessionId, this.onInteractionRequested);
      this.cancelRequest = task.cancel;
      window.parent.postMessage(
        { id: request.id, result: await task.promise },
        window.location.origin,
      );
    } catch (error) {
      this.onError?.(error);
      window.parent.postMessage(
        { id: request.id, error: parseLedgerError(error).toString() },
        window.location.origin,
      );
    } finally {
      this.lastRequestId = null;
      this.emitter.emit('message', event.data);
    }
  };

  request({ method, params, id = nanoid() }: Omit<RpcRequest, 'id'> & { id?: string }) {
    window.parent.postMessage({ id, method, params }, window.location.origin);
    return new Promise((resolve, reject) => {
      const off = this.emitter.on('message', (message) => {
        if (!isRpcResponse(message) || message.id !== id) return;
        off();
        if (isRpcResult(message)) resolve(message.result);
        else reject(message.error);
      });
    });
  }
  listen(
    options: {
      onNotConnected?: (request: HardwareRequest) => void;
      onInteractionRequested?: Interaction;
      onError?: (error: unknown) => void;
    } = {},
  ) {
    Object.assign(this, options);
    window.addEventListener('message', this.listener);
    return () => window.removeEventListener('message', this.listener);
  }
  cancel() {
    this.cancelRequest?.();
    this.request({ method: 'ledger/sign/cancel' });
    const id = this.lastRequestId;
    this.lastRequestId = null;
    this.cancelRequest = undefined;
    return id;
  }
}

export function SignConnector() {
  return (
    <section>
      <h1>Connect Ledger</h1>
      <p>Connect and unlock your Ledger device to continue.</p>
      <button type="button">Connect</button>
    </section>
  );
}
