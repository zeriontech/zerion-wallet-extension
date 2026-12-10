import React from 'react';
import type { WalletPortfolio } from 'src/modules/zerion-api/requests/wallet-get-portfolio';
import { formatCurrencyValue } from 'src/shared/units/formatCurrencyValue';

interface Props {
  walletPortfolio: WalletPortfolio | undefined;
  currency: string;
}

const percentage = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

export function PercentageChange({ walletPortfolio, currency }: Props) {
  const relative = walletPortfolio?.change24h.relative;
  const absolute = walletPortfolio?.change24h.absolute;
  const color = relative == null || relative >= 0 ? 'var(--positive-500)' : 'var(--negative-500)';
  return (
    <div>
      <strong>
        {walletPortfolio ? formatCurrencyValue(walletPortfolio.totalValue, 'en', currency) : ' '}
      </strong>
      {relative == null ? (
        <div> </div>
      ) : (
        <div style={{ color }}>
          <span>
            {relative > 0 ? '+' : ''}
            {percentage.format(relative)}%
          </span>
          {absolute == null ? null : (
            <span> ({formatCurrencyValue(Math.abs(absolute), 'en', currency)})</span>
          )}{' '}
          <span>Today</span>
        </div>
      )}
    </div>
  );
}
