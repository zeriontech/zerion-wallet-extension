import React from 'react';
import type { AddressBookEntry } from 'src/background/Wallet/model/types';
export function AddressBookRow({
  entry,
  rightSlot,
  showAddressHint = true,
}: {
  entry: AddressBookEntry;
  rightSlot?: React.ReactNode;
  showAddressHint?: boolean;
}) {
  return (
    <div>
      <strong>{entry.name ?? entry.address}</strong>
      {showAddressHint && entry.name && <small>{entry.address}</small>}
      {rightSlot}
    </div>
  );
}
