import { opaqueType, unwrapOpaqueType, type Opaque } from '../type-utils/Opaque';
export type LocallyEncoded = Opaque<string, 'LocallyEncoded'>;
const key = '2024-06-18';
const xor = (value: string) => [...value].map((char, index) => String.fromCharCode(char.charCodeAt(0) ^ key.charCodeAt(index % key.length))).join('');
export const encodeForMasking = (value: string) => opaqueType<LocallyEncoded>(btoa(xor(value)));
export const decodeMasked = (value: LocallyEncoded) => xor(atob(unwrapOpaqueType(value)));
