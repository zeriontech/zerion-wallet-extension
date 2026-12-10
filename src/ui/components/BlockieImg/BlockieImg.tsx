import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { isSolanaAddress } from 'src/modules/solana/shared';
import { createIcon } from './blockies';
import { generateSolanaBlockie } from './generateSolanaBlockie';

export function BlockieImg({ address, size, borderRadius }: { address: string; size: number; borderRadius: number }) {
  const icon = useMemo(() => isSolanaAddress(address) ? generateSolanaBlockie(normalizeAddress(address), size) : createIcon({ seed: normalizeAddress(address), size: 8, scale: (size / 8) * window.devicePixelRatio }), [address, size]);
  const root = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    Object.assign(icon.style, { borderRadius: `${borderRadius}px`, width: `${size}px`, height: `${size}px`, display: 'block' });
    root.current?.appendChild(icon);
    return () => icon.remove();
  }, [icon, size, borderRadius]);
  return <span ref={root} />;
}
