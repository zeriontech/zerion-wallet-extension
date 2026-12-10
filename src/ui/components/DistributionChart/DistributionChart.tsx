import React from 'react';
import { buildDistributionItems, computeTiles } from './sliceAndDice';
import { tintBackground, useAccentColors } from './accentColor';
import type { DistributionItem } from './types';

export function DistributionChart({
  items: rawItems,
  width = 320,
  height = 180,
}: {
  items: DistributionItem[];
  width?: number;
  height?: number;
  [key: string]: unknown;
}) {
  const items = buildDistributionItems(rawItems);
  const accents = useAccentColors(items);
  return (
    <div style={{ position: 'relative', width, height }}>
      {computeTiles(items, width, height).map(({ item, x, y, w, h }) => (
        <div
          key={item.id}
          title={item.label}
          style={{
            position: 'absolute',
            left: x,
            top: y,
            width: w,
            height: h,
            background: tintBackground(accents[item.id]),
          }}
        >
          {item.label}
        </div>
      ))}
    </div>
  );
}
