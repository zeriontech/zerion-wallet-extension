import React, { type ReactNode } from 'react';

export type PositionsListFilter =
  | { type: 'network'; chainId: string }
  | { type: 'protocol'; appId: string };

export function PositionsListDialog({
  open,
  onClose,
  address,
  title,
  filter,
}: {
  open: boolean;
  onClose: () => void;
  address: string;
  title: ReactNode;
  filter: PositionsListFilter | null;
}) {
  if (!open) return null;
  return (
    <dialog
      open
      data-address={address}
      data-filter={
        filter
          ? `${filter.type}:${filter.type === 'network' ? filter.chainId : filter.appId}`
          : undefined
      }
    >
      <header>
        {title}
        <button onClick={onClose}>Close</button>
      </header>
    </dialog>
  );
}
