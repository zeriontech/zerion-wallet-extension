import React, { useEffect, useRef } from 'react';
import { BarController, BarElement, Chart, LinearScale, TimeScale, Tooltip } from 'chart.js';
import type {
  PerpCandle,
  PerpCandleInterval,
} from 'src/modules/hyperliquid/api/requests/perp-candle-snapshot.types';
import type { PerpFill } from 'src/modules/hyperliquid/api/requests/perp-user-fills.types';
import './adapter';
import {
  CandlestickController,
  CandlestickElement,
  type CandlestickPoint,
} from './candlestickPlugin';

Chart.register(
  BarController,
  BarElement,
  LinearScale,
  TimeScale,
  Tooltip,
  CandlestickController,
  CandlestickElement,
);

interface Props {
  candles: PerpCandle[];
  height: number;
  interval?: PerpCandleInterval;
  coin?: string;
  fills: PerpFill[];
  displayName: string;
}

export function CandleChart({ candles, height, coin, displayName }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!canvas.current || !candles.length) return;
    const data: CandlestickPoint[] = candles.map((item) => ({
      x: item.t,
      o: +item.o,
      h: +item.h,
      l: +item.l,
      c: +item.c,
    }));
    const chart = new Chart(canvas.current, {
      type: 'bar',
      data: {
        datasets: [
          { type: 'bar', label: `${displayName} ${coin ?? ''}`.trim(), data: data as never },
        ],
      },
      options: {
        animation: false,
        maintainAspectRatio: false,
        parsing: false,
        scales: { x: { type: 'time' }, y: { type: 'linear', position: 'right' } },
      },
    });
    return () => chart.destroy();
  }, [candles, coin, displayName]);
  return (
    <div style={{ height, position: 'relative' }}>
      <canvas ref={canvas} />
    </div>
  );
}
