import React from 'react';
import type { WalletGroup } from 'src/shared/types/WalletGroup';
import { WalletOrigin } from 'src/shared/WalletOrigin';
import { isHardwareContainer, isMnemonicContainer } from 'src/shared/types/validators';

export function needsBackup(group: WalletGroup) {
  return (
    isMnemonicContainer(group.walletContainer) &&
    group.origin === WalletOrigin.extension &&
    group.lastBackedUp == null
  );
}

export function BackupInfoNote({ group }: { group: WalletGroup }) {
  if (group.lastBackedUp != null)
    return (
      <span>
        Last Backup:{' '}
        {new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(group.lastBackedUp)}
      </span>
    );
  if (group.origin === WalletOrigin.extension) return <span>⚠ Never backed up</span>;
  if (group.origin === WalletOrigin.imported)
    return (
      <span>
        {isHardwareContainer(group.walletContainer) ? 'Connected' : 'Imported'} on{' '}
        {new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'medium' }).format(
          group.created,
        )}
      </span>
    );
  return null;
}
