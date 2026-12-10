export const wait = <T = void>(ms = 1000, result?: T) =>
  new Promise<T>((resolve) => setTimeout(resolve, ms, result as T));
