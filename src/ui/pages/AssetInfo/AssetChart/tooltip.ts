import type { TooltipOptions } from 'chart.js';
import { deserializeAssetChartActions } from './helpers';

type ExternalTooltip = TooltipOptions<'scatter'>['external'];

function tooltipElement(chart: Parameters<NonNullable<ExternalTooltip>>[0]['chart']) {
  let element = chart.canvas.parentNode?.querySelector<HTMLDivElement>('.chartjs-tooltip');
  if (!element) {
    element = document.createElement('div');
    element.className = 'chartjs-tooltip';
    Object.assign(element.style, {
      opacity: '1',
      pointerEvents: 'none',
      position: 'absolute',
      fontSize: '12px',
      letterSpacing: '0.38px',
      whiteSpace: 'nowrap',
      transition: 'opacity 0.3s ease-in-out, filter 0.2s',
    });
    chart.canvas.parentNode?.appendChild(element);
  }
  return element;
}

function row(serialized: string, label?: string) {
  const item = deserializeAssetChartActions(serialized);
  const line = document.createElement('div');
  line.textContent = `${label ?? item.title} ${item.balance} ${item.value}`;
  line.style.color =
    item.direction === 'in'
      ? 'var(--positive-500)'
      : item.direction === 'out'
        ? 'var(--negative-500)'
        : '';
  return line;
}

export const externalTooltip: ExternalTooltip = ({ chart, tooltip }) => {
  const element = tooltipElement(chart);
  if (!tooltip.opacity || !tooltip.title[0]) {
    element.replaceChildren();
    element.style.opacity = '0';
    element.style.filter = 'blur(4px)';
    return;
  }
  if (tooltip.body) {
    const total = tooltip.title[0];
    const count = Number(tooltip.beforeBody[0]);
    const preview = tooltip.body[0]?.lines ?? [];
    if (count === 1) element.replaceChildren(row(total));
    else {
      const nodes = preview.map((item) => row(item));
      if (count > preview.length) {
        const more = document.createElement('div');
        const rest = count - preview.length;
        more.textContent = `+${rest} item${rest > 1 ? 's' : ''}`;
        nodes.push(more);
      }
      nodes.push(row(total, 'Total'));
      element.replaceChildren(...nodes);
    }
  }
  const right = chart.width / 2 < tooltip.caretX;
  const middle = chart.width * 0.3 < tooltip.caretX && tooltip.caretX < chart.width * 0.7;
  element.style.opacity = '1';
  element.style.filter = 'blur(0px)';
  element.style.left = `${chart.canvas.offsetLeft + tooltip.caretX}px`;
  element.style.top = `${chart.canvas.offsetTop + tooltip.caretY}px`;
  element.style.transform =
    middle && element.clientWidth > chart.width * 0.4
      ? 'translate(-50%, 8px)'
      : right
        ? 'translate(calc(-100% - 8px), -8px)'
        : 'translate(8px, -8px)';
};
