import type { Perp } from '../zerion-api/requests/search-query';
import type { PerpMetaAndAssetCtxsResponse } from './api/requests/perp-meta-and-asset-ctxs.types';
import { getPerpIconUrl } from './getPerpIconUrl';
import { getPerpDisplayName } from './parsePerpId';
export type PerpSortField = 'volume' | 'price' | 'change';
export type PerpSortDirection = 'asc' | 'desc';
export interface PerpSorting {
  field: PerpSortField;
  direction: PerpSortDirection;
}
export const DEFAULT_SORTING: PerpSorting = { field: 'volume', direction: 'desc' };
const number = (v: string | null | undefined) =>
  v == null || !Number.isFinite(Number(v)) ? null : Number(v);
export function selectPerps(
  data: Array<PerpMetaAndAssetCtxsResponse | null | undefined>,
  { sorting, query, limit }: { sorting: PerpSorting; query?: string; limit?: number },
): Perp[] {
  const result: Perp[] = [];
  for (const pair of data)
    if (pair)
      pair[0].universe.forEach((asset, index) => {
        const ctx = pair[1][index];
        if (!ctx || asset.isDelisted) return;
        const price = number(ctx.markPx),
          previous = number(ctx.prevDayPx);
        result.push({
          id: asset.name,
          name: asset.name,
          symbol: getPerpDisplayName(asset.name),
          iconUrl: getPerpIconUrl(asset.name),
          verified: !asset.isDelisted,
          new: false,
          meta: {
            price,
            relativeChange1d: price != null && previous ? (price - previous) / previous : null,
            maxLeverage: asset.maxLeverage,
            volume24h: number(ctx.dayNtlVlm),
          },
        });
      });
  const term = query?.trim().toLowerCase(),
    field =
      sorting.field === 'volume'
        ? 'volume24h'
        : sorting.field === 'price'
          ? 'price'
          : 'relativeChange1d',
    sign = sorting.direction === 'desc' ? -1 : 1;
  const filtered = term
    ? result.filter(
        (x) => x.name.toLowerCase().includes(term) || x.symbol.toLowerCase().includes(term),
      )
    : result;
  filtered.sort((a, b) => {
    const av = a.meta[field] as number | null,
      bv = b.meta[field] as number | null;
    return av == null ? (bv == null ? 0 : 1) : bv == null ? -1 : (av - bv) * sign;
  });
  return limit == null ? filtered : filtered.slice(0, limit);
}
