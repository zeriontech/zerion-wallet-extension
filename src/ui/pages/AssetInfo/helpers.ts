import type { GroupedFungiblePosition } from 'src/ui/components/Positions/types';
import { getPositionChange24h, getPositionValue } from 'src/ui/components/Positions/change24h';
import { minus } from 'src/shared/typography';

export function getColor(value?: number) {
  return value ? (value > 0 ? 'var(--positive-500)' : 'var(--negative-500)') : 'var(--black)';
}

export function getSign(value?: number) {
  return value ? (value > 0 ? '+' : minus) : '';
}

export interface AssetChange24h {
  relative: number | null;
  absolute: number;
}

export function getAssetChange24h(positions: GroupedFungiblePosition[]): AssetChange24h | null {
  const entries = positions.flatMap((position) => {
    const change = getPositionChange24h(position);
    return change ? [{ change, value: getPositionValue(position) }] : [];
  });
  if (!entries.length) return null;
  if (entries.length === 1) return entries[0].change;
  const absolute = entries.reduce((sum, item) => sum + item.change.absolute, 0);
  const current = entries.reduce((sum, item) => sum + item.value, 0);
  const previous = current - absolute;
  return { absolute, relative: previous > 0 ? (absolute / previous) * 100 : null };
}
