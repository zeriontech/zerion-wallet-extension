import type { Chart, Plugin, TooltipOptions } from 'chart.js';
import type { PerpCandleInterval } from 'src/modules/hyperliquid/api/requests/perp-candle-snapshot.types';
import { Theme } from 'src/ui/features/appearance';

export interface CursorState {
  x: number;
  y: number;
  t: number;
}

function lineColor(theme: Theme) {
  return theme === Theme.dark ? '#4b4b4d' : '#e1e1e1';
}

export function drawHorizontalLinePlugin({ getCursor, getTheme, getCurrency }: {
  getCursor(): CursorState | null;
  getTheme(): Theme;
  getCurrency(): string;
}): Plugin {
  return { id: 'perpHorizontalLine', afterDraw(chart) {
    const cursor = getCursor();
    if (!cursor || cursor.y < chart.chartArea.top || cursor.y > chart.chartArea.bottom) return;
    const value = chart.scales.y?.getValueForPixel(cursor.y);
    if (value == null) return;
    const ctx = chart.ctx;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = lineColor(getTheme());
    ctx.beginPath();
    ctx.moveTo(chart.chartArea.left, cursor.y);
    ctx.lineTo(chart.chartArea.right, cursor.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fff';
    ctx.fillText(`${getCurrency()} ${value}`, chart.chartArea.right - 72, cursor.y - 3);
    ctx.restore();
  } };
}

export function drawVerticalLinePlugin({ getCursor, getTheme, getInterval }: {
  getCursor(): CursorState | null;
  getTheme(): Theme;
  getInterval(): PerpCandleInterval | undefined;
}): Plugin {
  return { id: 'perpVerticalLine', afterDraw(chart) {
    const cursor = getCursor();
    if (!cursor || cursor.x < chart.chartArea.left || cursor.x > chart.chartArea.right) return;
    const ctx = chart.ctx;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = lineColor(getTheme());
    ctx.beginPath();
    ctx.moveTo(cursor.x, chart.chartArea.top);
    ctx.lineTo(cursor.x, chart.chartArea.bottom);
    ctx.stroke();
    ctx.setLineDash([]);
    const includeTime = !getInterval()?.endsWith('d') && getInterval() !== '1w' && getInterval() !== '1M';
    ctx.fillText(new Date(cursor.t).toLocaleString('en', includeTime ? { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' } : { year: 'numeric', month: 'short', day: 'numeric' }), cursor.x + 4, chart.chartArea.bottom + 14);
    ctx.restore();
  } };
}

type Ohlcv = { open: number; high: number; low: number; close: number; volume: number };

function tooltipElement(chart: Chart) {
  const parent = chart.canvas.parentElement;
  let node = parent?.querySelector<HTMLDivElement>('.perp-candle-tooltip');
  if (!node) {
    node = document.createElement('div');
    node.className = 'perp-candle-tooltip';
    Object.assign(node.style, { position: 'absolute', pointerEvents: 'none', background: '#2d2d31', color: '#fff', padding: '8px 12px', borderRadius: '8px' });
    parent?.append(node);
  }
  return node;
}

export function createExternalTooltip({ getCurrency, getOhlcv, getCursor, getTradesSection }: {
  getCurrency(): string;
  getOhlcv(index: number): Ohlcv | null;
  getCursor(): CursorState | null;
  getTradesSection?(candleTime: number): HTMLElement | null;
}): TooltipOptions['external'] {
  return ({ chart, tooltip }) => {
    const node = tooltipElement(chart);
    const index = tooltip.dataPoints?.find((point) => chart.data.datasets[point.datasetIndex]?.type === 'candlestick')?.dataIndex;
    const data = index == null ? null : getOhlcv(index);
    if (!data || !tooltip.opacity) {
      node.style.opacity = '0';
      return;
    }
    const content = document.createElement('div');
    content.textContent = `O ${data.open} H ${data.high} L ${data.low} C ${data.close} V ${data.volume} ${getCurrency()}`;
    const cursor = getCursor();
    const trades = cursor && getTradesSection?.(cursor.t);
    if (trades) content.append(trades);
    node.replaceChildren(content);
    Object.assign(node.style, { opacity: '1', left: `${tooltip.caretX}px`, top: `${tooltip.caretY}px` });
  };
}
