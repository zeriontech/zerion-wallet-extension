import { getAbsoluteChange24h } from 'src/shared/units/getAbsoluteChange24h';
import type { GroupedFungiblePosition } from './types';

export function getPositionValue(position: Pick<GroupedFungiblePosition, 'value'>) {
  return Number(position.value) || 0;
}

export interface PositionChange24h {
  relative: number;
  absolute: number;
}

export function getPositionChange24h(
  position: Pick<GroupedFungiblePosition, 'value' | 'relativeChange24h' | 'absoluteChange24h'> & {
    asset: Pick<GroupedFungiblePosition['asset'], 'price'>;
  },
): PositionChange24h | null {
  const value = getPositionValue(position);
  const relative = position.relativeChange24h ?? position.asset.price?.relativeChange24h;
  if (relative == null) return null;
  return {
    relative,
    absolute:
      position.relativeChange24h != null && position.absoluteChange24h != null
        ? position.absoluteChange24h
        : getAbsoluteChange24h(value, relative / 100),
  };
}
