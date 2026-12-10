import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useCurrency } from 'src/modules/currency/useCurrency';
import type { Fungible } from 'src/modules/zerion-api/types/Fungible';
import type { Perp } from 'src/modules/zerion-api/requests/search-query';
import { formatCurrencyValue } from 'src/shared/units/formatCurrencyValue';
import { formatPriceValue } from 'src/shared/units/formatPriceValue';
import { walletPort } from 'src/ui/shared/channels';
import { useSearchQuery } from './useSearchQuery';

const percentage = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

function AssetRow({
  item,
  section,
  pathname,
}: {
  item: Fungible;
  section: string;
  pathname: string;
}) {
  const { currency } = useCurrency();
  const change = item.meta.relativeChange1d;
  return (
    <li>
      <Link
        to={`/asset/${item.id}`}
        onClick={() => {
          void walletPort.request('addRecentSearch', { fungibleId: item.id });
          void walletPort.request('trackUiEvent', {
            name: 'assetClicked',
            data: { assetId: item.id, assetName: item.name, pathname, section },
          });
        }}
      >
        {item.iconUrl ? <img src={item.iconUrl} width={36} height={36} alt="" /> : null}
        <strong>{item.symbol}</strong> <span>{item.name}</span>
        {item.meta.price == null ? null : (
          <span>{formatPriceValue(item.meta.price, 'en', currency)}</span>
        )}
        {item.meta.marketCap == null ? null : (
          <small>
            {formatCurrencyValue(item.meta.marketCap, 'en', currency, {
              notation: 'compact',
              maximumFractionDigits: 1,
            })}{' '}
            MCAP
          </small>
        )}
        {change == null ? null : (
          <small style={{ color: change >= 0 ? 'var(--positive-500)' : 'var(--negative-500)' }}>
            {change > 0 ? '+' : ''}
            {percentage.format(change)}%
          </small>
        )}
      </Link>
    </li>
  );
}

function PerpRow({ item }: { item: Perp }) {
  return (
    <li>
      <Link to={`/perps/${encodeURIComponent(item.name)}`}>
        <strong>{item.symbol}</strong> <span>PERP</span>{' '}
        <small>Up to {item.meta.maxLeverage}× leverage</small>
      </Link>
    </li>
  );
}

export function Search() {
  const { currency } = useCurrency();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const initial = params.get('query') ?? '';
  const [value, setValue] = useState(initial);
  useEffect(() => {
    if ((params.get('query') ?? '') === value.trim()) return;
    const timer = setTimeout(
      () => setParams(value.trim() ? { query: value } : {}, { replace: true }),
      500,
    );
    return () => clearTimeout(timer);
  }, [params, setParams, value]);
  const query = value.trim();
  const results = useSearchQuery({ query, currency });
  const history = useQuery({
    queryKey: ['wallet/getSearchHistory'],
    queryFn: () => walletPort.request('getSearchHistory') as Promise<string[]>,
    enabled: !query,
    suspense: false,
  });
  const data = (results.data?.data ?? {}) as { fungibles?: Fungible[]; perps?: Perp[] };
  const items = useMemo(
    () => [...(data.perps ?? []), ...(data.fungibles ?? [])],
    [data.perps, data.fungibles],
  );

  return (
    <main style={{ padding: 16 }}>
      <h1>Search</h1>
      <input
        type="search"
        autoFocus
        placeholder="Search tokens"
        value={value}
        onChange={(event) => setValue(event.currentTarget.value)}
      />
      {query ? (
        <>
          <h2>Results</h2>
          {results.isLoading ? (
            <p>Loading…</p>
          ) : items.length ? (
            <ul>
              {items.map((item) =>
                'implementations' in item ? (
                  <AssetRow key={item.id} item={item} pathname={pathname} section="Search" />
                ) : (
                  <PerpRow key={item.id} item={item} />
                ),
              )}
            </ul>
          ) : (
            <p>No results</p>
          )}
        </>
      ) : history.data?.length ? (
        <>
          <header>
            <h2>Recent</h2>
            <button
              type="button"
              aria-label="Clear recent search"
              onClick={() =>
                void walletPort.request('clearSearchHistory').then(() => history.refetch())
              }
            >
              Clear
            </button>
          </header>
          <ul>
            {history.data.map((id) => (
              <li key={id}>
                <Link to={`/asset/${id}`}>{id}</Link>
                <button
                  type="button"
                  aria-label="Remove item from recent"
                  onClick={() =>
                    void walletPort
                      .request('removeRecentSearch', { fungibleId: id })
                      .then(() => history.refetch())
                  }
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </main>
  );
}
