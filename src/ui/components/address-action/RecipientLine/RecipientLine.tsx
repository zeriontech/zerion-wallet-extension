import React from 'react';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { toChecksumAddress } from 'src/modules/ethereum/toChecksumAddress';
import { truncateAddress } from 'src/ui/shared/truncateAddress';
import { BlockieImg } from '../../BlockieImg';
import { NetworkIcon } from '../../NetworkIcon';

export function RecipientLine({ caption, recipientAddress, recipientName, network, showNetworkIcon, onCopy }: {
  caption: string; recipientAddress: string; recipientName: string | null; network: NetworkInfo; showNetworkIcon: boolean; onCopy: () => void;
}) {
  const address = toChecksumAddress(recipientAddress);
  const label = recipientName && recipientName !== recipientAddress ? recipientName : truncateAddress(address, 15);
  return <div><span style={{ position: 'relative' }}><BlockieImg address={address} size={36} borderRadius={8} />{showNetworkIcon ? <NetworkIcon size={20} name={network.name} src={network.iconUrl ?? ''} /> : null}</span><small>{caption}</small><button type="button" title={address} onClick={() => { void navigator.clipboard.writeText(address); onCopy(); }}>{label}</button></div>;
}
