export function copy(text: string) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  const node = document.createElement('textarea');
  node.value = text;
  document.body.append(node);
  node.select();
  document.execCommand('copy');
  node.remove();
}
