import React from 'react';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { truncateAddress } from 'src/ui/shared/truncateAddress';
import { BlockieImg } from '../BlockieImg';

export function AddressListItem({ address, localName }: { address: string; localName: string | null }) {
  const normalized = normalizeAddress(address);
  return <><BlockieImg address={address} size={36} borderRadius={10} /><span><strong>{localName || truncateAddress(normalized, 5)}</strong><small>{normalized}</small></span></>;
}
