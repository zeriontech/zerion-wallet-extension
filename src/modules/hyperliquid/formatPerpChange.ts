import { formatPercent } from 'src/shared/units/formatPercent';

/**
 * Formats a perp's 24h price change, e.g. `0.0182` → `+1.82%`. Unlike a
 * fungible's `relativeChange1d`, a perp's is a fraction and not a percentage.
 */
export function formatPerpChange(relativeChange1d: number) {
  const percent = formatPercent(relativeChange1d * 100, 'en', { maximumFractionDigits: 2 });
  return `${relativeChange1d > 0 ? '+' : ''}${percent}%`;
}
