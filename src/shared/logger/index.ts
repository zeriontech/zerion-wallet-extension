export enum Loglevel {
  debug,
  info,
  warn,
  error,
  silent,
}
const current = process.env.NODE_ENV === 'development' ? Loglevel.debug : Loglevel.warn;
export function logToConsole<M extends 'log' | 'table' | 'group' | 'groupEnd'>(
  level: Loglevel,
  method: M,
  ...args: Parameters<Console[M]>
) {
  if (level >= current && level < Loglevel.silent)
    (console[method] as (...args: unknown[]) => void)(...args);
}
export const log = (level: Loglevel, ...args: unknown[]) => logToConsole(level, 'log', ...args);
export const logTable = (level: Loglevel, ...args: Parameters<Console['table']>) =>
  logToConsole(level, 'table', ...args);
