import React from 'react';
import type { LocalAddressAction } from 'src/modules/ethereum/transactions/addressAction';

export function SpeedUp({
  onDismiss,
  onSuccess,
}: {
  wallet: unknown;
  addressAction: LocalAddressAction;
  onDismiss: () => void;
  onSuccess: () => void;
}) {
  return (
    <div>
      <h2>Speed Up Transaction</h2>
      <button onClick={onDismiss}>Back</button>
      <button onClick={onSuccess}>Speed Up</button>
    </div>
  );
}
