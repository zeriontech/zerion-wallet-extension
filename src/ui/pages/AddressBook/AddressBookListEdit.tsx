import React from 'react';
import type { AddressBookEntry } from 'src/background/Wallet/model/types';
import { AddressBookRow } from './AddressBookRow';
export function AddressBookListEdit({
  entries,
  onEditEntry,
  onRemoveEntry,
}: {
  entries: AddressBookEntry[];
  onReorder: (next: AddressBookEntry[]) => void;
  onEditEntry: (entry: AddressBookEntry) => void;
  onRemoveEntry: (entry: AddressBookEntry) => void;
}) {
  return (
    <>
      {entries.map((entry) => (
        <AddressBookRow
          key={entry.address}
          entry={entry}
          rightSlot={
            <>
              <button title="Edit" onClick={() => onEditEntry(entry)}>
                Edit
              </button>
              <button title="Remove" onClick={() => onRemoveEntry(entry)}>
                Remove
              </button>
            </>
          }
        />
      ))}
    </>
  );
}
