import React from 'react';
import type { AnyAddressAction } from 'src/modules/ethereum/transactions/addressAction';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { WarningContent } from '../PreSignWarning';
import { TransactionWarning } from '../PreSignWarning';
import { ReceiverAddressBlock } from './ReceiverAddressBlock';

export function UnknownReceiverDialog({ open, onClose, receiverAddress, network, warning, onConfirm }: {
  open: boolean; onClose: () => void; senderAddress: string; receiverAddress: string;
  network: NetworkInfo | null; addressAction: AnyAddressAction | null; warning: WarningContent | null; onConfirm: () => void;
}) {
  if (!open) return null;
  return <div role="dialog" aria-modal="true"><h2>Unknown Recepient</h2><p>This address isn’t saved in your wallets or Address Book</p><ReceiverAddressBlock address={receiverAddress} network={network} /><TransactionWarning warning={warning} /><button type="button" onClick={onClose}>Cancel</button><button type="button" onClick={onConfirm}>{warning ? 'Send Anyway' : 'Send'}</button></div>;
}
