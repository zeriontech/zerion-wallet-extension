import React, { useMemo, useState } from 'react';
import { useFetchDappIcon } from '../DappIconFetcher/useFetchDappIcon';

type Props = { url: string; size: number | string; style?: React.CSSProperties; priorityUrl?: string | null };

export function SiteFaviconImg({ url, size, priorityUrl, style, ...props }: Props & React.ImgHTMLAttributes<HTMLImageElement>) {
  const { data } = useFetchDappIcon(url);
  const sources = useMemo(() => Array.from(new Set([priorityUrl, data, `${url}/favicon.png`, `${url}/favicon.ico`].filter(Boolean) as string[])), [priorityUrl, data, url]);
  const [index, setIndex] = useState(0);
  const source = sources[index];
  if (!source) {
    let label = '◎';
    try { label = new URL(url).hostname.split('.').at(-2)?.slice(0, 2) || label; } catch {}
    return <span style={{ width: size, height: size, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', ...style }}>{label}</span>;
  }
  return <img {...props} src={source} style={{ width: size, height: size, ...style }} onError={() => setIndex((value) => value + 1)} />;
}
