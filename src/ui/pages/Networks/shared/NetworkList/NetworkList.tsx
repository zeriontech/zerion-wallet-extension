import React from 'react';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { Networks } from 'src/modules/networks/Networks';
export function NetworkList({
  title,
  networkList,
  getItemTo,
  getItemIconEnd,
  renderItemActions,
}: {
  title?: string | null;
  renderItemActions?: (item: NetworkInfo) => React.ReactNode;
  networks: Networks;
  networkList: NetworkInfo[];
  getItemTo?: (item: NetworkInfo) => string;
  getItemIconEnd?: (item: NetworkInfo) => React.ReactNode;
  previousListLength?: number;
}) {
  return (
    <section>
      {title && <h2>{title}</h2>}
      <ul>
        {networkList.map((network) => (
          <li key={network.id}>
            <a href={getItemTo?.(network) ?? `/networks/network/${network.id}`}>{network.name}</a>
            {renderItemActions?.(network)}
            {getItemIconEnd?.(network)}
          </li>
        ))}
      </ul>
    </section>
  );
}
