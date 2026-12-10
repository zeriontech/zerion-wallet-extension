import React from 'react';
import type { DistributionItem } from 'src/ui/components/DistributionChart';
import { formatCurrencyValue } from 'src/shared/units/formatCurrencyValue';

export function DistributionItemTitle({ item }: { item: DistributionItem }) {
  return (
    <span>
      {item.iconNode}
      <strong>{item.label}</strong> {formatCurrencyValue(item.value, 'en', 'USD')}
    </span>
  );
}
