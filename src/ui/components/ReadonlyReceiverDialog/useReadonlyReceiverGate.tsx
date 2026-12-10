import React, { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { isReadonlyContainer } from 'src/shared/types/validators';
import { getWalletGroupByAddress } from 'src/ui/shared/requests/getWalletGroupByAddress';
import { usePreferences } from 'src/ui/features/preferences/usePreferences';
import { ReadonlyReceiverDialog } from './ReadonlyReceiverDialog';

export function useReadonlyReceiverGate({ to, fire }: { to: string | null | undefined; fire: () => void }): { guardedFire: () => void; dialog: React.ReactNode } {
  const address = to ? normalizeAddress(to) : null;
  const [open, setOpen] = useState(false);
  const { preferences, setPreferences } = usePreferences();
  const { data: group } = useQuery({ queryKey: ['getWalletGroupByAddress', address], queryFn: () => getWalletGroupByAddress(address as string), enabled: Boolean(address), suspense: false });
  const wallet = group && address ? group.walletContainer.wallets.find((item) => normalizeAddress(item.address) === address) ?? null : null;
  const excluded = address ? preferences?.addressesExcludedFromReceiverReadonlyWarning?.includes(address) : false;
  const shouldGate = Boolean(group && isReadonlyContainer(group.walletContainer) && !excluded);
  const guardedFire = useCallback(() => shouldGate ? setOpen(true) : fire(), [shouldGate, fire]);
  const proceed = useCallback(({ dontShowAgain }: { dontShowAgain: boolean }) => {
    if (dontShowAgain && address) {
      const current = preferences?.addressesExcludedFromReceiverReadonlyWarning ?? [];
      if (!current.includes(address)) setPreferences({ addressesExcludedFromReceiverReadonlyWarning: [...current, address] });
    }
    setOpen(false);
    fire();
  }, [address, preferences, setPreferences, fire]);
  return { guardedFire, dialog: <ReadonlyReceiverDialog open={open} onClose={() => setOpen(false)} wallet={wallet} onProceed={proceed} /> };
}
