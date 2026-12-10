import React from 'react';
import type { PerpSortField, PerpSorting } from 'src/modules/hyperliquid/selectPerps';

const options: [PerpSortField, string][] = [
  ['volume', 'Volume'],
  ['price', 'Price'],
  ['change', '24h change'],
];

export function PerpsSortDialog({
  open,
  onClose,
  sorting,
  onSelect,
}: {
  open: boolean;
  onClose(): void;
  sorting: PerpSorting;
  onSelect(value: PerpSorting): void;
}) {
  if (!open) return null;
  return (
    <div role="dialog" aria-label="Sort by">
      {options.map(([field, label]) => (
        <button
          key={field}
          type="button"
          aria-pressed={field === sorting.field}
          onClick={() => {
            onSelect({ field, direction: 'desc' });
            onClose();
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
