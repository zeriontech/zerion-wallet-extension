import React from 'react';
import type { ActionRate } from 'src/modules/zerion-api/requests/wallet-get-actions';
import { formatTokenValue } from 'src/shared/units/formatTokenValue';

export function RateLine({ rate }: { rate: ActionRate }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 24 }}>
      <span>Rate</span>
      <strong>{`${formatTokenValue(rate[0].value, rate[0].symbol)} = ${formatTokenValue(rate[1].value, rate[1].symbol)}`}</strong>
    </div>
  );
}
