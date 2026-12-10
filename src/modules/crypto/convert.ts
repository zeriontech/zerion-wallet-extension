export const utf8ToUint8Array = (value: string) => new TextEncoder().encode(value);
export const uint8ArrayToUtf8 = (value: Uint8Array) => new TextDecoder().decode(value);
export const arrayBufferToUtf8 = (value: ArrayBuffer) => uint8ArrayToUtf8(new Uint8Array(value));

export function base64ToUint8Array(value: string) {
  return Uint8Array.from(globalThis.atob(value), (char) => char.charCodeAt(0));
}

export function uint8ArrayToBase64(value: Uint8Array) {
  let binary = '';
  for (const byte of value) binary += String.fromCharCode(byte);
  return globalThis.btoa(binary);
}

export const arrayBufferToBase64 = (value: ArrayBuffer | Uint8Array) =>
  uint8ArrayToBase64(value instanceof Uint8Array ? value : new Uint8Array(value));
export const base64ToArrayBuffer = (value: string) => base64ToUint8Array(value).buffer;
