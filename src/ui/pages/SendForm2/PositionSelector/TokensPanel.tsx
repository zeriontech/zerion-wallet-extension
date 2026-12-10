import React from 'react';
import type { Networks } from 'src/modules/networks/Networks';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';

export function TokensPanel({ positions, onSelect }: {
  address: string;
  positions: FungiblePosition[];
  networks: Networks;
  defaultSelectedNetwork: string | null;
  onSelectedNetworkChange: (chainId: string | null) => void;
  onSelect: (position: FungiblePosition) => void;
  open: boolean;
}) {
  return <div>{positions.map((position) => <button type="button" key={`${position.chain.id}-${position.fungible.id}`} onClick={() => onSelect(position)}>{position.fungible.symbol}</button>)}</div>;
}
