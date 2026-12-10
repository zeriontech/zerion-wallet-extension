import React from 'react';
import type { PerpFill } from 'src/modules/hyperliquid/api/requests/perp-user-fills.types';
import { classifyFill } from 'src/modules/hyperliquid/classifyFill';

export function HistoryBlock({ fills, displayName }: { fills: PerpFill[]; displayName: string }) {
  return (
    <section>
      <h2>History</h2>
      {fills.length ? (
        <ul>
          {fills.map((fill) => (
            <li key={`${fill.tid}-${fill.time}`}>
              <b>{classifyFill(fill).label}</b> {fill.sz} {displayName} @ {fill.px}
            </li>
          ))}
        </ul>
      ) : (
        <p>No trades yet</p>
      )}
    </section>
  );
}

export function HistoryBlockSkeleton() {
  return <section aria-busy="true">History</section>;
}
