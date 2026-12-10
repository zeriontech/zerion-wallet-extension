import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useCurrency } from 'src/modules/currency/useCurrency';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import { useStore } from 'src/shared/store/useStore';
import { preferenceStore } from 'src/ui/features/appearance';
import { computeChartRangeDisplay, type WalletChartPoint } from './computeChartRangeDisplay';

const periods = ['1h', '1d', '1w', '1m', '1y', 'max'] as const;

export function WalletPositionsChart({ address }: { address: string }) {
  const { currency } = useCurrency();
  const { hideBalances } = useStore(preferenceStore);
  const [period, setPeriod] = useState<(typeof periods)[number]>('1d');
  const query = useQuery({
    queryKey: ['wallet/chart', address, currency, period],
    queryFn: () => ZerionAPI.walletGetChart({ addresses: [address], currency, period }),
    enabled: Boolean(address),
    keepPreviousData: true,
  });
  const points = useMemo<WalletChartPoint[]>(() => {
    const data = (
      query.data as { data?: { points?: { timestamp: number; value: number }[] } } | undefined
    )?.data;
    return data?.points?.map(({ timestamp, value }) => [timestamp * 1000, value, null]) ?? [];
  }, [query.data]);
  const display = computeChartRangeDisplay({
    points,
    startRangeIndex: null,
    endRangeIndex: null,
    currency,
    hideBalances,
  });

  return (
    <section aria-label="Wallet Balance">
      <h2>Wallet Balance</h2>
      {query.isError ? (
        <p>Couldn’t load the chart. Please try again later.</p>
      ) : query.isLoading ? (
        <p>Loading…</p>
      ) : (
        <>
          <strong>{display.balance ?? '•••••'}</strong>
          <p style={{ color: display.changeColor }}>{display.change ?? '•••'}</p>
          <svg aria-label="Price chart" viewBox="0 0 320 100" role="img">
            {points.length > 1 ? (
              <polyline
                fill="none"
                stroke="currentColor"
                points={points
                  .map(
                    ([, value], index) =>
                      `${(index * 320) / (points.length - 1)},${100 - (value / Math.max(...points.map((point) => point[1]), 1)) * 100}`,
                  )
                  .join(' ')}
              />
            ) : null}
          </svg>
        </>
      )}
      <div>
        {periods.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={period === value}
            onClick={() => setPeriod(value)}
          >
            {value === 'max' ? 'Max' : value.toUpperCase()}
          </button>
        ))}
      </div>
    </section>
  );
}
