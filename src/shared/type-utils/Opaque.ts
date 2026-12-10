export type Opaque<T, Name> = { readonly value: T; readonly type: Name };
export const opaqueType = <T extends Opaque<unknown, unknown>>(value: T['value']) => value as T;
export const unwrapOpaqueType = <T extends Opaque<unknown, unknown>>(value: T) => value as T['value'];
