import React from 'react';
import { formatTokenValue } from 'src/shared/units/formatTokenValue';

export function AssetQuantity({ sign = '', quantity }: { sign?: string; quantity: string }) {
  return (
    <span>
      {sign}
      {formatTokenValue(quantity)}
    </span>
  );
}
