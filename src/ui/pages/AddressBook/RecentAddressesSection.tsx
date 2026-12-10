import React from 'react';
import { AddressBookRow } from './AddressBookRow';
export function RecentAddressesSection({
  addresses,
  onAdd,
}: {
  addresses: string[];
  onAdd: (address: string) => void;
}) {
  if (!addresses.length) return null;
  return (
    <section>
      <h2>Recent</h2>
      {addresses.map((address) => (
        <AddressBookRow
          key={address}
          entry={{ address }}
          rightSlot={
            <button title="Add to Address Book" onClick={() => onAdd(address)}>
              Add
            </button>
          }
        />
      ))}
    </section>
  );
}
