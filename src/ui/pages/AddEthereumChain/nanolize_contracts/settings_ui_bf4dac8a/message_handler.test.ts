import { expect, test, vi } from 'vitest';

vi.hoisted(() => {
  const runtime = globalThis.valueOf() as typeof globalThis;
  runtime.window = new EventTarget() as Window & typeof globalThis;
});

import { hardwareMessageHandler } from '../../../HardwareWalletConnection/shared/messageHandler';

class ReceivingWindow extends EventTarget {
  messages: Array<{ message: unknown; targetOrigin: string }> = [];

  postMessage(message: unknown, targetOrigin: string) {
    this.messages.push({ message, targetOrigin });
  }
}

test('posts requests and settles only from matching RPC responses', async () => {
  const receiver = new ReceivingWindow();
  const request = { id: 'request-1', method: 'get-address', params: { index: 0 } };

  const resultPromise = hardwareMessageHandler.request<{ address: string }>(
    request,
    receiver as unknown as Window,
  );

  expect(receiver.messages).toEqual([{ message: request, targetOrigin: '*' }]);

  window.dispatchEvent(new MessageEvent('message', { data: null }));
  window.dispatchEvent(
    new MessageEvent('message', {
      data: { id: 'another-request', result: { address: 'wrong' } },
    }),
  );

  let state = 'pending';
  resultPromise.then(() => {
    state = 'resolved';
  });
  await Promise.resolve();
  expect(state).toBe('pending');

  window.dispatchEvent(
    new MessageEvent('message', {
      data: { id: 'request-1', result: { address: '0x1234' } },
    }),
  );
  await expect(resultPromise).resolves.toEqual({ address: '0x1234' });

  const emptyRequest = { id: '', method: 'empty-result' };
  const emptyResultPromise = hardwareMessageHandler.request<null>(
    emptyRequest,
    receiver as unknown as Window,
  );
  window.dispatchEvent(new MessageEvent('message', { data: { id: '', result: null } }));
  await expect(emptyResultPromise).resolves.toBeNull();

  const failingRequest = { id: 'request-2', method: 'fail' };
  const errorPromise = hardwareMessageHandler.request(
    failingRequest,
    receiver as unknown as Window,
  );
  window.dispatchEvent(
    new MessageEvent('message', {
      data: { id: 'request-2', error: { code: 4001, message: 'User rejected' } },
    }),
  );
  await expect(errorPromise).rejects.toEqual({ code: 4001, message: 'User rejected' });

  expect(receiver.messages).toEqual([
    { message: request, targetOrigin: '*' },
    { message: emptyRequest, targetOrigin: '*' },
    { message: failingRequest, targetOrigin: '*' },
  ]);

  hardwareMessageHandler.destroy();

  const detachedRequest = { id: 'request-3', method: 'after-destroy' };
  const detachedPromise = hardwareMessageHandler.request(
    detachedRequest,
    receiver as unknown as Window,
  );
  let detachedState = 'pending';
  detachedPromise.then(
    () => {
      detachedState = 'resolved';
    },
    () => {
      detachedState = 'rejected';
    },
  );
  window.dispatchEvent(
    new MessageEvent('message', {
      data: { id: 'request-3', result: 'unexpected' },
    }),
  );
  await Promise.resolve();

  expect(detachedState).toBe('pending');
  expect(receiver.messages.at(-1)).toEqual({
    message: detachedRequest,
    targetOrigin: '*',
  });
});
