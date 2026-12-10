import React from 'react';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import type { Networks } from 'src/modules/networks/Networks';

export function InputPositionSelector({ positions, defaultSelectedTab, onSelect, open, onClose }: {
  positions: FungiblePosition[]; networks: Networks | null; defaultSelectedTab?: string | null;
  onSelect: (chainId: string, fungibleId: string, selectedTab: string | null) => void; open: boolean; onClose: () => void;
}) {
  if (!open) return null;
  return <div role="dialog" aria-label="Pay with">{positions.map((position) => <button key={`${position.chain.id}:${position.fungible.id}`} onClick={() => { onSelect(position.chain.id, position.fungible.id, defaultSelectedTab ?? null); onClose(); }}>{position.fungible.name} · {position.amount.quantity}</button>)}</div>;
}
