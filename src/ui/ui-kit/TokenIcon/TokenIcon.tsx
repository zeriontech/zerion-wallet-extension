import React from 'react';
import { Image2 } from '../MediaFallback';
export function TokenIcon({ src, symbol, size = 32, style, title }: { src?: string | null; symbol?: string; size?: number; style?: React.CSSProperties; title?: string }) {
  const fallback = <span data-image-src={String(src)} style={{ userSelect: 'none', background: 'var(--neutral-300)', borderRadius: '50%', textAlign: 'center', lineHeight: `${size}px`, fontSize: size <= 24 ? 8 : size <= 36 ? 10 : 14, display: 'block', width: size, height: size, ...style }}>{symbol?.slice(0, 3) || '???'}</span>;
  return src ? <Image2 src={src} alt="" title={title} style={{ width: size, height: size, display: 'block', ...style }} renderError={() => fallback} /> : fallback;
}
