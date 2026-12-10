import React from 'react';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { BlockieImg } from '../BlockieImg';
import { NetworkIcon } from '../NetworkIcon';
import { useReceiverDisplayName } from '../ReceiverAddressDialog';

export function ReceiverAddressBlock({ address, network }: { address: string; network: NetworkInfo | null }) {
  const normalized = normalizeAddress(address);
  const display = useReceiverDisplayName(normalized);
  const name = display.addressBookName || display.walletName || display.handle;
  return <div><span style={{ position: 'relative' }}><BlockieImg address={normalized} size={36} borderRadius={10} />{network ? <NetworkIcon size={20} name={network.name} src={network.iconUrl ?? ''} /> : null}</span><div><small>Recipient</small>{name ? <strong>{name}</strong> : null}<div>{normalized}</div></div><button type="button" onClick={() => navigator.clipboard.writeText(normalized)}>Copy</button></div>;
}
