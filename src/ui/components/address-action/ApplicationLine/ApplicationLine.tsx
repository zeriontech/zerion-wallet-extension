import React from 'react';
import type { AnyAddressAction } from 'src/modules/ethereum/transactions/addressAction';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { toChecksumAddress } from 'src/modules/ethereum/toChecksumAddress';
import { truncateAddress } from 'src/ui/shared/truncateAddress';
import { BlockieImg } from '../../BlockieImg';
import { NetworkIcon } from '../../NetworkIcon';

export function ApplicationLine({ addressAction, network }: { addressAction: Pick<AnyAddressAction, 'label'>; network: NetworkInfo }) {
  const label = addressAction.label as any;
  const raw = label?.contract?.address as string | undefined;
  const address = raw ? toChecksumAddress(raw) : '';
  const name = label?.contract?.dapp?.name && label.contract.dapp.name !== raw ? label.contract.dapp.name : truncateAddress(address, 4);
  return <div><BlockieImg address={address} size={36} borderRadius={8} /><NetworkIcon size={20} name={network.name} src={network.iconUrl ?? ''} /><small>{label?.displayTitle}</small><strong>{name}</strong>{address ? <button onClick={() => void navigator.clipboard.writeText(address)}>{truncateAddress(address, 4)}</button> : null}</div>;
}

export function ApplicationWalletLine({ caption, address: raw, network, onCopy }: { caption: string | null; address: string; network: NetworkInfo; onCopy: () => void }) {
  const address = toChecksumAddress(raw);
  return <div><BlockieImg address={address} size={36} borderRadius={8} /><NetworkIcon size={20} name={network.name} src={network.iconUrl ?? ''} />{caption ? <small>{caption}</small> : null}<button title={address} onClick={() => { void navigator.clipboard.writeText(address); onCopy(); }}>{truncateAddress(address, 4)}</button></div>;
}
