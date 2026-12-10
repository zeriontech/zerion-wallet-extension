import React from 'react';
import type { ActionFee } from 'src/modules/zerion-api/requests/wallet-get-actions';
import { formatCurrencyValue } from 'src/shared/units/formatCurrencyValue';
import { formatTokenValue } from 'src/shared/units/formatTokenValue';

export function FeeLine({ fee }: { fee: ActionFee }) {
  const value =
    fee.amount.value == null
      ? null
      : formatCurrencyValue(fee.amount.value, 'en', fee.amount.currency);
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 24 }}>
      <span>Network Fee</span>
      {fee.free ? (
        <strong style={{ color: 'var(--primary)' }}>Free</strong>
      ) : (
        <strong>
          {formatTokenValue(fee.amount.quantity, fee.fungible?.symbol)}
          {value ? ` (${value})` : ''}
        </strong>
      )}
    </div>
  );
}
