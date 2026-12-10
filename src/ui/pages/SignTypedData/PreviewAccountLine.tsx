import React from 'react';
import { toChecksumAddress } from 'src/modules/ethereum/toChecksumAddress';
import { BlockieImg } from 'src/ui/components/BlockieImg';
import { CopyableAddress } from 'src/ui/components/address-action/CopyableAddress';
import { truncateAddress } from 'src/ui/shared/truncateAddress';

export function getPreviewAccount({
  signerAddress,
  actionAddress,
}: {
  signerAddress: string;
  actionAddress?: string | null;
}): { address: string; isOtherAccount: boolean } {
  if (actionAddress && actionAddress.toLowerCase() !== signerAddress.toLowerCase()) {
    return { address: actionAddress, isOtherAccount: true };
  }
  return { address: signerAddress, isOtherAccount: false };
}

export function PreviewAccountLine({
  signerAddress,
  actionAddress,
}: {
  signerAddress: string;
  actionAddress?: string | null;
}) {
  const preview = getPreviewAccount({ signerAddress, actionAddress });
  if (!preview.isOtherAccount) return null;
  const address = toChecksumAddress(preview.address);
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 12px' }}>
      <BlockieImg address={address} size={36} borderRadius={8} />
      <div>
        <div style={{ color: 'var(--neutral-500)', fontSize: 12 }}>
          Balance changes shown for Safe
        </div>
        <CopyableAddress address={address}>{truncateAddress(address, 4)}</CopyableAddress>
      </div>
    </div>
  );
}
