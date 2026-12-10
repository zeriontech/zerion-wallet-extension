import BigNumber from 'bignumber.js';
import { isNumeric } from 'src/shared/isNumeric';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';

export type PriceImpact =
  | { kind: 'n/a' }
  | { kind: 'profit'; ratio: number }
  | { kind: 'zero' }
  | { kind: 'loss'; level: 'low' | 'medium' | 'high'; ratio: number };

export function ratioToPriceImpact(ratio: number | null): PriceImpact {
  if (ratio == null) return { kind: 'n/a' };
  if (ratio > 0) return { kind: 'profit', ratio };
  if (ratio === 0) return { kind: 'zero' };
  return { kind: 'loss', ratio, level: ratio >= -0.05 ? 'low' : ratio >= -0.15 ? 'medium' : 'high' };
}

export function calculatePriceImpactFromPositions({ inputValue, outputValue, inputPosition, outputPosition }: {
  inputValue: string | null;
  outputValue: string | null;
  inputPosition: FungiblePosition | null;
  outputPosition: FungiblePosition | null;
}): PriceImpact | null {
  if (inputValue == null || !isNumeric(inputValue)) return null;
  const inputPrice = inputPosition?.fungible.meta.price ?? null;
  const outputPrice = outputPosition?.fungible.meta.price ?? null;
  if (inputPrice == null || outputPrice == null) return ratioToPriceImpact(null);
  const input = new BigNumber(inputValue || 0).times(inputPrice);
  const output = new BigNumber(outputValue || 0).times(outputPrice);
  return ratioToPriceImpact(input.gt(0) && output.gt(0) ? output.minus(input).div(input).toNumber() : null);
}

export function getPriceImpactPercentage(priceImpact: PriceImpact): number | null {
  return priceImpact.kind === 'zero' ? 0 : priceImpact.kind === 'loss' || priceImpact.kind === 'profit' ? priceImpact.ratio * 100 : null;
}
