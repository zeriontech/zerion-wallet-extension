import React, { useMemo, useState } from 'react';
import type { PerpMetaAndAssetCtxsResponse } from 'src/modules/hyperliquid/api/requests/perp-meta-and-asset-ctxs.types';
import {
  DEFAULT_SORTING,
  selectPerps,
  type PerpSorting,
} from 'src/modules/hyperliquid/selectPerps';
import { PerpsMarketRow } from './PerpsMarketRow';
import { PerpsSortDialog } from './PerpsSortDialog';

export function PerpsMarketsList({
  dexList,
  positionsLoading,
  markets = [],
}: {
  dexList: (string | undefined)[];
  positionsLoading: boolean;
  markets?: (PerpMetaAndAssetCtxsResponse | null)[];
}) {
  const [sorting, setSorting] = useState<PerpSorting>(DEFAULT_SORTING);
  const [dialog, setDialog] = useState(false);
  const rows = useMemo(() => selectPerps(markets, { sorting }), [markets, sorting]);
  if (positionsLoading || !rows.length) return null;
  return (
    <section data-dex-count={dexList.length}>
      <h2>
        Markets{' '}
        <button type="button" onClick={() => setDialog(true)}>
          Sort
        </button>
      </h2>
      {rows.map((perp) => (
        <PerpsMarketRow key={perp.id} perp={perp} />
      ))}
      <PerpsSortDialog
        open={dialog}
        onClose={() => setDialog(false)}
        sorting={sorting}
        onSelect={setSorting}
      />
    </section>
  );
}
