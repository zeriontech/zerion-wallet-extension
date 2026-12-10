import React from 'react';
import type { AppPortfolio } from 'src/ui/components/Positions/types';
import { formatCurrencyValue } from 'src/shared/units/formatCurrencyValue';
import { AppLink } from './AppLink';
import { EmptyPositionsView } from './EmptyPositionsView';

export function PositionList({
  apps,
  address,
  dappChain,
}: {
  apps: AppPortfolio[];
  address: string | null;
  moveGasPositionToFront: boolean;
  dappChain: string | null;
  stickyOffset?: number;
  confidentialPanel?: boolean;
}) {
  if (!apps.length) return <EmptyPositionsView />;
  return (
    <div data-address={address || undefined} data-chain={dappChain || undefined}>
      {apps.map((app) => (
        <section key={app.app.id}>
          <h3>{app.app.name}</h3>
          <AppLink app={app.app} />
          <strong>{formatCurrencyValue(app.value, 'en', 'USD')}</strong>
          {app.groups
            .flatMap((group) => group.fungiblePositions)
            .map((position) => (
              <div key={position.id}>
                {position.asset.name} {position.convertedQuantity}
              </div>
            ))}
        </section>
      ))}
    </div>
  );
}

export function Positions({
  dappChain,
  selectedChain,
  onChainChange,
}: {
  dappChain: string | null;
  selectedChain: string | null;
  onChainChange: (value: string | null) => void;
}) {
  return (
    <section data-dapp-chain={dappChain || undefined} data-chain={selectedChain || undefined}>
      <button onClick={() => onChainChange(null)}>All Networks</button>
    </section>
  );
}
