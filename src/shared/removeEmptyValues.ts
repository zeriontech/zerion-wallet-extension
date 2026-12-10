export function removeEmptyValues<T extends object>(obj: T) { return Object.fromEntries(Object.entries(obj).filter(([, value]) => value != null && value !== '')) as Partial<T>; }
