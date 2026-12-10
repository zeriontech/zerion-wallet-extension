import { useCallback, useMemo } from 'react';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { AddressBookEntry } from 'src/background/Wallet/model/types';
import { usePreferences } from 'src/ui/features/preferences';

const clean = (entry: AddressBookEntry): AddressBookEntry => ({ address: normalizeAddress(entry.address), name: entry.name?.trim() || undefined });
export function useAddressBook() {
  const { preferences, setPreferences } = usePreferences();
  const entries = useMemo(() => preferences?.addressBook ?? [], [preferences?.addressBook]);
  const upsert = useCallback((entry: AddressBookEntry) => {
    const value = clean(entry);
    const index = entries.findIndex((current) => normalizeAddress(current.address) === value.address);
    setPreferences({ addressBook: index < 0 ? [...entries, value] : entries.map((current, i) => i === index ? value : current) });
  }, [entries, setPreferences]);
  const remove = useCallback((address: string) => {
    const target = normalizeAddress(address);
    setPreferences({ addressBook: entries.filter((entry) => normalizeAddress(entry.address) !== target) });
  }, [entries, setPreferences]);
  const reorder = useCallback((addressBook: AddressBookEntry[]) => setPreferences({ addressBook }), [setPreferences]);
  const find = useCallback((address: string) => {
    const target = normalizeAddress(address);
    return entries.find((entry) => normalizeAddress(entry.address) === target);
  }, [entries]);
  const has = useCallback((address: string) => Boolean(find(address)), [find]);
  return { entries, upsert, remove, reorder, has, find };
}
