export const isTruthy = <T>(value: T | null | undefined | void): value is T => Boolean(value);
