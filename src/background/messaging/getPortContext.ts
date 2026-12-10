import type { RuntimePort } from '../webapis/RuntimePort';
export function getPortContext(port: RuntimePort) {
  const sender = port.sender;
  const origin =
    sender && 'origin' in sender
      ? sender.origin
      : sender?.url
        ? new URL(sender.url).origin
        : undefined;
  return { origin, tabId: sender?.tab?.id };
}
