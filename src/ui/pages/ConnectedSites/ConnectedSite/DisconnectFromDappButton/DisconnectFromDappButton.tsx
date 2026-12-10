import React from 'react';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import { useRemovePermissionMutation } from '../../shared/useRemovePermission';
export function DisconnectFromDappButton({ wallet, origin, onSuccess }: { origin: string; originTitle: string; wallet: ExternallyOwnedAccount; onSuccess?: () => void }) {
  const mutation = useRemovePermissionMutation({ onSuccess });
  return <button disabled={mutation.isLoading} onClick={() => mutation.mutate({ origin, address: wallet.address })}>{mutation.isLoading ? 'Disconnecting…' : 'Disconnect Wallet'}</button>;
}
