import type { InteractionItem, InteractionModeFunction } from 'chart.js/auto';
import { Interaction } from 'chart.js/auto';
import { getRelativePosition } from 'chart.js/helpers';
import type { ParsedAssetChartPoint } from './types';

declare module 'chart.js' {
  interface InteractionModeMap {
    magneticActions: InteractionModeFunction;
  }
}

Interaction.modes.magneticActions = (chart, event) => {
  const fallback = Interaction.modes.index(chart, event, { axis: 'x', intersect: false })[0];
  if (!fallback) return [];
  const position = getRelativePosition(event, chart);
  let closest: InteractionItem | undefined;
  Interaction.evaluateInteractionItems(chart, 'xy', position, (element, datasetIndex, index) => {
    if (
      Math.abs(element.x - position.x) <= 4 &&
      'raw' in element &&
      (element.raw as ParsedAssetChartPoint)?.extra
    ) {
      if (!closest || Math.abs(element.x - position.x) < Math.abs(closest.element.x - position.x)) {
        closest = { element, datasetIndex, index };
      }
    }
  });
  const dx = fallback.element.x - position.x;
  const dy = fallback.element.y - position.y;
  return !closest || Math.hypot(dx, dy) < 8 ? [fallback] : [closest];
};
