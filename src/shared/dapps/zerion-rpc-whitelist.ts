export function isWhitelistedForZerionRpc(origin: string | undefined) {
  if (!origin) return false;
  try {
    const host = new URL(origin).hostname;
    return host === 'safe.global' || host.endsWith('.safe.global');
  } catch {
    return false;
  }
}
