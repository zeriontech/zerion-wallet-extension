import React from 'react';
import { getPriceImpactPercentage, type PriceImpact } from '../shared/price-impact';

export function PriceImpactWarning({ priceImpact }: { priceImpact: PriceImpact | null }) {
  if (!priceImpact || priceImpact.kind === 'zero' || priceImpact.kind === 'profit' || (priceImpact.kind === 'loss' && priceImpact.level !== 'high')) return null;
  return priceImpact.kind === 'n/a' ? <div role="alert"><strong>Price unknown</strong><span>We can't verify the value you'll receive.</span></div>
    : <div role="alert"><strong>High Price Impact</strong><span>{getPriceImpactPercentage(priceImpact)?.toFixed(2)}%</span></div>;
}
