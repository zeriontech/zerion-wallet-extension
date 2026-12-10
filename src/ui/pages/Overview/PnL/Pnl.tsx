import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useCurrency } from 'src/modules/currency/useCurrency';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import { formatCurrencyValue } from 'src/shared/units/formatCurrencyValue';
import { useAddressParams } from 'src/ui/shared/user-address/useAddressParams';
import * as styles from './Pnl.module.css';

const percentage = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

function Value({
  relative,
  absolute,
  currency,
}: {
  relative: number;
  absolute: number;
  currency: string;
}) {
  const sign = absolute > 0 ? '+' : absolute < 0 ? '−' : '';
  return (
    <span
      style={{
        color:
          absolute > 0
            ? 'var(--positive-500)'
            : absolute < 0
              ? 'var(--negative-500)'
              : 'var(--black)',
      }}
    >
      {sign}
      {percentage.format(Math.abs(relative * 100))}% (
      {formatCurrencyValue(Math.abs(absolute), 'en', currency)})
    </span>
  );
}

export function Pnl() {
  const { currency } = useCurrency();
  const { params, ready } = useAddressParams();
  const query = useQuery({
    queryKey: ['wallet/pnl', params.address, currency],
    queryFn: () => ZerionAPI.walletGetPnl({ addresses: [params.address], currency }),
    enabled: ready,
    retry: false,
  });
  const pnl = (
    query.data as
      | {
          data?: {
            totalPnl: number;
            relativeTotalPnl: number;
            realizedPnl: number;
            relativeRealizedPnl: number;
            unrealizedPnl: number;
            relativeUnrealizedPnl: number;
          };
        }
      | undefined
  )?.data;
  return (
    <section aria-label="All-time PnL">
      <h2>All-time PnL</h2>
      {query.isLoading ? (
        <p> </p>
      ) : query.isError ? (
        <Link className={styles.gradientText} to="/premium">
          Get Premium
        </Link>
      ) : pnl ? (
        <>
          <Value relative={pnl.relativeTotalPnl} absolute={pnl.totalPnl} currency={currency} />
          <dl>
            <dt>Realized PnL</dt>
            <dd>
              <Value
                relative={pnl.relativeRealizedPnl}
                absolute={pnl.realizedPnl}
                currency={currency}
              />
            </dd>
            <dt>Unrealized PnL</dt>
            <dd>
              <Value
                relative={pnl.relativeUnrealizedPnl}
                absolute={pnl.unrealizedPnl}
                currency={currency}
              />
            </dd>
          </dl>
        </>
      ) : (
        <p>—</p>
      )}
    </section>
  );
}
