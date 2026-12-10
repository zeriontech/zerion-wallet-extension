type ValueOf<T> = T[keyof T];
type OneOfByKey<T> = { [K in keyof T]: Required<Pick<T, K>> & Partial<Record<Exclude<keyof T, K>, never>> };
export type OneOf<T> = ValueOf<OneOfByKey<T>>;
export type AtLeastOneOf<T> = ValueOf<{ [K in keyof T]: Required<Pick<T, K>> & Partial<T> }>;
