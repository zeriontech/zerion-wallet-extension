export function isAllowedMessage(event: MessageEvent, targetIframeElement: HTMLIFrameElement) {
  return event.origin === 'null' && event.source === targetIframeElement.contentWindow;
}
