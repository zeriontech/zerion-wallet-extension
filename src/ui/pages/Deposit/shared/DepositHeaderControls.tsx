import React from 'react';

export function DepositHeaderControls({ address, onSettings, settingsDisabled = false }: { address: string | null; onSettings?: () => void; settingsDisabled?: boolean }) {
  return <div>{onSettings || settingsDisabled ? <button type="button" title="Change provider" aria-label="Change provider" disabled={settingsDisabled} onClick={onSettings}>Settings</button> : null}{address ? <span>{address}</span> : null}</div>;
}
