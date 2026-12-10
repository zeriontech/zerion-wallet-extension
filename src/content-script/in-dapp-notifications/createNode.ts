export function createNode(tagName: string, props: Record<string, unknown> | null, ...children: (string | HTMLElement | null)[]) {
  if (tagName === 'svg') throw new Error('Not implemented: svg');
  const element = document.createElement(tagName);
  for (const [key, value] of Object.entries(props || {})) { if (key === 'style' && typeof value !== 'string') throw new Error('style must be a string'); if (key in element) (element as unknown as Record<string, unknown>)[key] = value ?? ''; else if (value == null || value === false) element.removeAttribute(key); else element.setAttribute(key, String(value)); }
  children.forEach((child) => { if (child != null) element.append(typeof child === 'string' ? document.createTextNode(child) : child); });
  return element;
}
