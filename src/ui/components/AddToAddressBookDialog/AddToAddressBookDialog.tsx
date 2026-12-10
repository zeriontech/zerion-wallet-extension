import React from 'react';

export function AddToAddressBookDialog({ address, onClose, onSubmit, ...props }: any) {
  return <dialog open {...props}><form onSubmit={onSubmit}><h2>Add to Address Book</h2><input name="address" defaultValue={address} /><input name="name" autoFocus /><button type="button" onClick={onClose}>Cancel</button><button type="submit">Save</button></form></dialog>;
}
