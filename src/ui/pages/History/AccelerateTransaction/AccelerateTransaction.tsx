import React, { useState } from 'react';
import type { LocalAddressAction } from 'src/modules/ethereum/transactions/addressAction';
import { CancelTx } from './CancelTx';
import { SpeedUp } from './SpeedUp';

export function AccelerateTransaction({
  addressAction,
  onSuccess,
}: {
  addressAction: LocalAddressAction;
  onSuccess: () => void;
}) {
  const [view, setView] = useState<'default' | 'speedup' | 'cancel'>('default');
  if (view === 'speedup')
    return (
      <SpeedUp
        wallet={null}
        addressAction={addressAction}
        onDismiss={() => setView('default')}
        onSuccess={onSuccess}
      />
    );
  if (view === 'cancel')
    return (
      <CancelTx
        wallet={null}
        addressAction={addressAction}
        onDismiss={() => setView('default')}
        onSuccess={onSuccess}
      />
    );
  return (
    <div>
      <p>Transaction pending...</p>
      <button onClick={() => setView('speedup')}>Speed Up</button>
      <button onClick={() => setView('cancel')}>Cancel</button>
    </div>
  );
}
