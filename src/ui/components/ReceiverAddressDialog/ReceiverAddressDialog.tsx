import React, { useMemo, useState } from 'react';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { AddressListItem } from './AddressListItem';
import { useReceiverAddressItems } from './useReceiverAddressItems';
import styles from './ReceiverAddressDialog.module.css';

export function ReceiverAddressDialog({ open, onClose, title = 'Recipient', predicate, validateMatch, onSelect, showAddressBookSection = true }: {
  open: boolean; onClose: () => void; title?: string; predicate?: (address: string) => boolean;
  validateMatch?: (address: string) => string; onSelect: (address: string) => void; showAddressBookSection?: boolean;
}) {
  const [query, setQuery] = useState('');
  const data = useReceiverAddressItems();
  const items = useMemo(() => [...data.recentItems, ...(showAddressBookSection ? data.addressBookItems : []), ...data.walletItems, ...data.watchlistItems]
    .filter((item, index, list) => list.findIndex((other) => normalizeAddress(other.address) === normalizeAddress(item.address)) === index)
    .filter((item) => (!predicate || predicate(item.address)) && (!query || `${item.name ?? ''} ${item.address}`.toLowerCase().includes(query.toLowerCase()))), [data, predicate, query, showAddressBookSection]);
  if (!open) return null;
  const direct = normalizeAddress(query.trim());
  const error = validateMatch && direct ? validateMatch(direct) : '';
  return <div role="dialog" aria-modal="true" className={styles.dialog}><h2>{title}</h2><button onClick={onClose}>×</button>
    <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search or enter an address" />
    {error ? <p>{error}</p> : null}
    <div>{items.map((item) => <button key={item.address} type="button" onClick={() => { onSelect(normalizeAddress(item.address)); onClose(); }}><AddressListItem address={item.address} localName={item.name} /></button>)}</div>
  </div>;
}
