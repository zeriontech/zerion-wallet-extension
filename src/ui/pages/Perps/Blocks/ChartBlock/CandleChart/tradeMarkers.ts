import type { PerpCandle } from 'src/modules/hyperliquid/api/requests/perp-candle-snapshot.types';
import type { PerpFill } from 'src/modules/hyperliquid/api/requests/perp-user-fills.types';
import { classifyFill } from 'src/modules/hyperliquid/classifyFill';
import { createNode } from 'src/content-script/in-dapp-notifications/createNode';
import { formatCurrencyValue } from 'src/shared/units/formatCurrencyValue';
import { formatPriceValue } from 'src/shared/units/formatPriceValue';
import { formatTokenValue } from 'src/shared/units/formatTokenValue';

export interface TradeBuckets {
  fillsByBucket: Map<number, PerpFill[]>;
}

function candleWidth(candles: PerpCandle[]) {
  const first = candles[0];
  return first ? first.T - first.t || (candles[1]?.t ?? first.t) - first.t : 0;
}

export function bucketFills(fills: PerpFill[], candles: PerpCandle[]): TradeBuckets | null {
  const width = candleWidth(candles);
  if (!width) return null;
  const start = candles[0].t;
  const end = candles[candles.length - 1].t + width;
  const fillsByBucket = new Map<number, PerpFill[]>();
  for (const fill of fills) {
    if (fill.time < start || fill.time > end) continue;
    const key = start + Math.floor((fill.time - start) / width) * width;
    const bucket = fillsByBucket.get(key);
    if (bucket) bucket.push(fill);
    else fillsByBucket.set(key, [fill]);
  }
  return fillsByBucket.size ? { fillsByBucket } : null;
}

export function getCandleBucketStart(time: number, candles: PerpCandle[]): number | null {
  const width = candleWidth(candles);
  return width ? candles[0].t + Math.floor((time - candles[0].t) / width) * width : null;
}

export function buildTradesTooltipSection(
  fills: PerpFill[],
  currency: string,
  displayName: string,
): HTMLElement {
  const root = createNode('div', {}, createNode('strong', {}, 'Trades'));
  for (const fill of [...fills].sort((a, b) => a.time - b.time)) {
    const kind = classifyFill(fill);
    const pnl = Number(fill.closedPnl);
    root.append(
      createNode(
        'div',
        {},
        createNode('span', {}, kind.label),
        createNode(
          'span',
          {},
          `${formatTokenValue(Number(fill.sz), displayName)} @ ${formatPriceValue(Number(fill.px), 'en', currency)}`,
        ),
        pnl ? createNode('span', {}, formatCurrencyValue(pnl, 'en', currency)) : null,
      ),
    );
  }
  return root;
}
