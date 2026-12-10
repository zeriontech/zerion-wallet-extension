import type { PerpFill } from './api/requests/perp-user-fills.types';
export interface FillKind {
  label: string;
  isLiquidation: boolean;
  isOpen: boolean;
  isLong: boolean;
}
export function classifyFill(fill: PerpFill): FillKind {
  const text = fill.dir.toLowerCase(),
    isLong = text.includes('long');
  return fill.liquidation
    ? { label: 'Liquidation', isLiquidation: true, isOpen: false, isLong }
    : { label: fill.dir, isLiquidation: false, isOpen: text.startsWith('open'), isLong };
}
