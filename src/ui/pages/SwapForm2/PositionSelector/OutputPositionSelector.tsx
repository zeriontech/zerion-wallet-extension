import React from 'react';
import type { Fungible } from 'src/modules/zerion-api/types/Fungible';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import type { Networks } from 'src/modules/networks/Networks';

export function OutputPositionSelector({ positions, receiverPositions, onSelect, open, onClose }: {
  positions: FungiblePosition[]; receiverPositions: FungiblePosition[]; networks: Networks; outputChainId: string | null; inputChainId: string | null;
  onSelect: (fungible: Fungible, chainId: string) => void; open: boolean; onClose: () => void;
}) {
  if (!open) return null;
  const all = [...positions, ...receiverPositions];
  return <div role="dialog" aria-label="Receive"><button aria-label="Close" onClick={onClose}>Close</button>{all.map((position) => <button key={`${position.chain.id}:${position.fungible.id}`} onClick={() => { onSelect(position.fungible, position.chain.id); onClose(); }}>{position.fungible.name} on {position.chain.name}</button>)}</div>;
}
