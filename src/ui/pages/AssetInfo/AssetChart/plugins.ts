import type { Plugin } from 'chart.js/auto';
import type { ParsedAssetChartPoint } from './types';

type Theme = 'light' | 'dark' | string;
const isLight = (theme: Theme) => theme === 'light';

export function drawDotPlugin({ getTheme }: { getTheme: () => Theme }): Plugin<'scatter'> {
  return {
    id: 'drawDot',
    afterDraw(chart) {
      const active = chart.getActiveElements()[0];
      if (
        !active ||
        !chart.ctx ||
        ('raw' in active.element && (active.element.raw as ParsedAssetChartPoint)?.extra)
      )
        return;
      const { x, y } = active.element.tooltipPosition(false);
      const ctx = chart.ctx;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = isLight(getTheme()) ? '#9c9fa8' : '#70737b';
      ctx.strokeStyle = isLight(getTheme()) ? '#ffffff' : '#16161a';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
      ctx.closePath();
      ctx.restore();
    },
  };
}

export function drawVerticalLinePlugin({ getTheme }: { getTheme: () => Theme }): Plugin<'scatter'> {
  return {
    id: 'verticalLine',
    afterDraw(chart) {
      const active = chart.getActiveElements()[0];
      if (!active || !chart.ctx) return;
      const { x, y } = active.element.tooltipPosition(false);
      const ctx = chart.ctx;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x, chart.chartArea.top);
      ctx.lineTo(x, y - 10);
      ctx.moveTo(x, y + 10);
      ctx.lineTo(x, chart.chartArea.bottom);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = isLight(getTheme()) ? '#e1e1e1' : '#4b4b4d';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.closePath();
      ctx.restore();
    },
  };
}

export const PULSE_CAP_CIRCLE_ID = 'asset-chart-pulse-cap-circle';

export function drawCapPointPlugin({ getTheme }: { getTheme: () => Theme }): Plugin<'scatter'> {
  return {
    id: 'capPoint',
    afterDraw(chart) {
      const marker = document.getElementById(PULSE_CAP_CIRCLE_ID);
      const active = chart.getActiveElements()[0];
      const points = chart.data.datasets[0]?.data as ParsedAssetChartPoint[] | undefined;
      if (!chart.ctx || active || points?.at(-1)?.extra) {
        marker?.style.setProperty('--cap-dot-opacity', '0');
        return;
      }
      const point = chart.getDatasetMeta(0).data.at(-1);
      if (!point || !marker) return;
      const rising = (points?.at(0)?.y || 0) <= (points?.at(-1)?.y || 0);
      const color = rising
        ? isLight(getTheme())
          ? '#1fc260'
          : '#31b566'
        : isLight(getTheme())
          ? '#ff4a4a'
          : '#ff5c5c';
      marker.style.setProperty('--pulse-color', color);
      marker.style.setProperty('--pulse-x', `${point.x}px`);
      marker.style.setProperty('--pulse-y', `${point.y}px`);
      marker.style.setProperty('--cap-dot-opacity', '1');
    },
  };
}
