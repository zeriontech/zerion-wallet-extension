import React from 'react';
import type { AnyAddressAction } from 'src/modules/ethereum/transactions/addressAction';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { getLabelLine } from '../getLabelLine';
import { RecipientLine } from '../RecipientLine';
import { ApplicationLine, ApplicationWalletLine } from '../ApplicationLine';
import { ActInfo } from '../ActInfo';

export function AddressActionDetails({ address, addressAction, network, showApplicationLine, singleAssetElementEnd }: {
  address: string; addressAction?: AnyAddressAction; network: NetworkInfo; allowanceQuantityCommon: string | null;
  customAllowanceQuantityBase: string | null; showApplicationLine: boolean; singleAssetElementEnd: React.ReactNode;
}) {
  const action = addressAction as any;
  const label = getLabelLine(action?.label);
  const showApp = showApplicationLine && (label?.kind === 'application-contract' || label?.kind === 'application-wallet');
  return <>{label?.kind === 'address' ? <RecipientLine caption={label.caption} recipientAddress={label.address} recipientName={label.name} network={network} showNetworkIcon={!showApp} onCopy={() => undefined} /> : null}{showApp && label?.kind === 'application-contract' && action ? <ApplicationLine addressAction={action} network={network} /> : null}{showApp && label?.kind === 'application-wallet' ? <ApplicationWalletLine caption={label.caption} address={label.address} network={network} onCopy={() => undefined} /> : null}{action?.acts?.map((act: any, index: number) => <ActInfo key={index} address={address} act={act} initialDelay={300 * index} elementEnd={action.acts.length === 1 ? singleAssetElementEnd : null} />)}</>;
}
