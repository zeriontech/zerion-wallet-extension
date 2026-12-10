import React from 'react';
export function RemoveAddressBookEntryDialog({
  open,
  onClose,
  address,
  name,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  address: string;
  name?: string;
  onConfirm: () => void;
}) {
  return open ? (
    <dialog open>
      <h2>Remove Address</h2>
      <p>Remove {name ?? address} from your address book?</p>
      <button onClick={onClose}>Cancel</button>
      <button onClick={onConfirm}>Remove</button>
    </dialog>
  ) : null;
}
