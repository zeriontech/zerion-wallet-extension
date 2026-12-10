const tags = new Set([
  'A',
  'AUDIO',
  'BUTTON',
  'DETAILS',
  'EMBED',
  'IFRAME',
  'INPUT',
  'KEYGEN',
  'LABEL',
  'SELECT',
  'TEXTAREA',
  'VIDEO',
]);
export function isInteractiveElement(node: EventTarget) {
  return node instanceof HTMLElement && tags.has(node.tagName);
}
