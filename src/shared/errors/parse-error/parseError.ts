export interface ParsedError { code: number | null; display: string | null; message: string }
export function parseError(error: Error): ParsedError {
  const message = error.message;
  const rawCode = 'code' in error ? Number(error.code) : null;
  let display: string | null = null;
  if (/insufficient funds|consumed \d+ of \d+ compute units|no record of a prior credit/i.test(message)) display = 'Insufficient Funds';
  else display = message.match(/"message\\?":\s*\\?"([^"]+)\\?"/)?.[1]?.replace('\\', '') ?? null;
  return { code: rawCode, display, message };
}
