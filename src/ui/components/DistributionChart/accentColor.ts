import { useEffect, useMemo, useState } from 'react';
import type { DistributionItem } from './types';

type Rgb = [number, number, number];
export const HARDCODED_CHAIN_ACCENTS: Record<string, Rgb> = {
  ethereum: [98, 126, 234],
  polygon: [130, 71, 229],
  'polygon-zkevm': [130, 71, 229],
  arbitrum: [40, 160, 240],
  optimism: [255, 4, 32],
  base: [0, 82, 255],
  'binance-smart-chain': [240, 185, 11],
  avalanche: [232, 65, 66],
  fantom: [25, 105, 255],
  xdai: [4, 132, 118],
  gnosis: [4, 132, 118],
  aurora: [112, 209, 0],
  zksync: [56, 102, 243],
  'zksync-era': [56, 102, 243],
  linea: [40, 40, 40],
  scroll: [255, 153, 102],
  zora: [0, 82, 255],
  blast: [252, 220, 60],
  mantle: [40, 40, 40],
  celo: [53, 208, 127],
  solana: [153, 69, 255],
  zero: [40, 40, 40],
};
const cache = new Map<string, Rgb | null>();

function dominantColor(url: string): Promise<Rgb | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onerror = () => resolve(null);
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 24;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return resolve(null);
        context.drawImage(image, 0, 0, 24, 24);
        const pixels = context.getImageData(0, 0, 24, 24).data;
        const buckets = new Map<number, { rgb: Rgb; count: number }>();
        for (let index = 0; index < pixels.length; index += 4) {
          const rgb: Rgb = [pixels[index], pixels[index + 1], pixels[index + 2]];
          const high = Math.max(...rgb),
            low = Math.min(...rgb);
          if (
            pixels[index + 3] < 128 ||
            (high && (high - low) / high < 0.15) ||
            high < 24 ||
            low > 232
          )
            continue;
          const key = ((rgb[0] >> 5) << 6) | ((rgb[1] >> 5) << 3) | (rgb[2] >> 5);
          const bucket = buckets.get(key) ?? { rgb: [0, 0, 0], count: 0 };
          rgb.forEach((value, channel) => {
            bucket.rgb[channel] += value;
          });
          bucket.count++;
          buckets.set(key, bucket);
        }
        const best = [...buckets.values()].sort((a, b) => b.count - a.count)[0];
        resolve(best ? (best.rgb.map((value) => Math.round(value / best.count)) as Rgb) : null);
      } catch {
        resolve(null);
      }
    };
    image.src = url;
  });
}

export function useAccentColors(items: DistributionItem[]): Record<string, Rgb | null> {
  const [, update] = useState(0);
  const signature = items
    .map((item) => `${item.id}:${item.accent ? 'h' : (item.iconUrl ?? '')}`)
    .join('|');
  useEffect(() => {
    let active = true;
    const urls = items
      .filter((item) => !item.accent && !item.isOthers && item.iconUrl && !cache.has(item.iconUrl))
      .map((item) => item.iconUrl!);
    if (!urls.length) return;
    void Promise.all(urls.map(async (url) => cache.set(url, await dominantColor(url)))).then(() => {
      if (active) update((value) => value + 1);
    });
    return () => {
      active = false;
    };
  }, [items, signature]);
  return useMemo(
    () =>
      Object.fromEntries(
        items.map((item) => [
          item.id,
          item.accent ?? (item.iconUrl ? (cache.get(item.iconUrl) ?? null) : null),
        ]),
      ),
    [items],
  );
}
export function tintBackground(accent: Rgb | null | undefined): string {
  return accent ? `rgba(${accent[0]}, ${accent[1]}, ${accent[2]}, 0.16)` : 'var(--neutral-200)';
}
