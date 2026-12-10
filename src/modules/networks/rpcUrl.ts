const proxyable = new Set(['https://rpc.zerion.io']);
export function maybeProxyRpcUrl(url: string, proxyBase: string | null | undefined): string {
  if (!proxyBase) return url;
  try {
    const parsed = new URL(url);
    return proxyable.has(parsed.origin) ? `${proxyBase.replace(/\/$/, '')}${parsed.pathname}${parsed.search}` : url;
  } catch { return url; }
}
