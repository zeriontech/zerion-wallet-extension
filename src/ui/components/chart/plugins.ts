import type { Plugin } from 'chart.js/auto';
import { Theme } from 'src/ui/features/appearance';

type Options = { getTheme: () => Theme };
export function drawVerticalLinePlugin({ getTheme }: Options): Plugin<'scatter'> {
  return {
    id: 'verticalLine',
    afterDraw(chart) {
      const point = chart.getActiveElements()?.[0]?.element.tooltipPosition(false);
      if (!point || !chart.ctx) return;
      const { ctx } = chart;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(point.x, chart.chartArea.top);
      ctx.lineTo(point.x, point.y - 10);
      ctx.moveTo(point.x, point.y + 10);
      ctx.lineTo(point.x, chart.chartArea.bottom);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = getTheme() === Theme.light ? '#e1e1e1' : '#4b4b4d';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.closePath();
      ctx.restore();
    },
  };
}
export function drawDotPlugin({ getTheme }: Options): Plugin<'scatter'> {
  return {
    id: 'drawDot',
    afterDraw(chart) {
      const point = chart.getActiveElements()?.[0]?.element.tooltipPosition(false);
      if (!point || !chart.ctx) return;
      const { ctx } = chart;
      const light = getTheme() === Theme.light;
      ctx.save();
      ctx.beginPath();
      ctx.arc(point.x, point.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = light ? '#9c9fa8' : '#70737b';
      ctx.strokeStyle = light ? '#ffffff' : '#16161a';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
      ctx.closePath();
      ctx.restore();
    },
  };
}
export function drawRangePlugin({
  getStartRangeX,
  getTheme,
}: Options & { getStartRangeX: () => number | null }): Plugin<'scatter'> {
  return {
    id: 'drawRange',
    afterDraw(chart) {
      const point = chart.getActiveElements()?.[0]?.element.tooltipPosition(false);
      const start = getStartRangeX();
      if (!point || !chart.ctx || !start) return;
      const { ctx } = chart;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(start, 0);
      ctx.lineTo(start, chart.height);
      ctx.lineTo(point.x, chart.height);
      ctx.lineTo(point.x, 0);
      ctx.closePath();
      ctx.fillStyle =
        getTheme() === Theme.light ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.1)';
      ctx.fill();
      ctx.restore();
    },
  };
}
