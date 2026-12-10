import React from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ActionLabel } from 'src/modules/zerion-api/requests/wallet-get-actions';
import { capitalize } from 'src/shared/capitalize';
import { WalletAvatar } from 'src/ui/components/WalletAvatar';
import { walletPort } from 'src/ui/shared/channels';
import { useCopyToClipboard } from 'src/ui/shared/useCopyToClipboard';

export function LabelLine({
  label,
  chain: _chain,
  actType: _actType,
}: {
  label: ActionLabel;
  chain: string | null;
  actType: string;
}) {
  const address = label.wallet?.address || label.contract?.address || '';
  const walletQuery = useQuery({
    queryKey: ['wallet/uiGetWalletByAddress', address],
    queryFn: () => walletPort.request<string, { address: string; groupId: null }, { name: string | null } | null>(
      'uiGetWalletByAddress',
      { address, groupId: null },
    ),
    enabled: Boolean(address),
    suspense: false,
  });
  const { handleCopy, isSuccess } = useCopyToClipboard({ text: address });
  const title = label.contract?.dapp.name || walletQuery.data?.name || label.wallet?.name;
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24 }}>
      <span>{label.displayTitle ? capitalize(label.displayTitle) : null}</span>
      <button type="button" disabled={!address} onClick={handleCopy} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {address ? <WalletAvatar size={20} address={address} borderRadius={4} /> : null}
        <strong>{title}</strong>
        {isSuccess ? <span>Copied</span> : null}
      </button>
    </div>
  );
}
