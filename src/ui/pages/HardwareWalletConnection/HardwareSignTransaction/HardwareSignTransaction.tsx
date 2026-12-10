import React, { useImperativeHandle } from 'react';
import { ethers } from 'ethers';
import { nanoid } from 'nanoid';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { Chain } from 'src/modules/networks/Chain';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { Networks } from 'src/modules/networks/Networks';
import { getNetworksStore } from 'src/modules/networks/networks-store.client';
import { createTypedData, serializePaymasterTx } from 'src/modules/ethereum/account-abstraction/createTypedData';
import { prepareTransaction } from 'src/modules/ethereum/transactions/prepareTransaction';
import { uiGetBestKnownTransactionCount } from 'src/modules/ethereum/transactions/getBestKnownTransactionCount/uiGetBestKnownTransactionCount';
import type { StringBase64 } from 'src/shared/types/StringBase64';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
import { invariant } from 'src/shared/invariant';
import type { SignTransactionResult } from 'src/ui/hardware-wallet/types';
import { getLedgerIframeController, postLedgerSignParams } from 'src/ui/hardware-wallet/useLedgerIframeController';
import { hardwareMessageHandler } from '../shared/messageHandler';

export async function signRegularOrPaymasterTx({ messageHandler, transaction: incoming, derivationPath, contentWindow }: {
  messageHandler: typeof hardwareMessageHandler; transaction: IncomingTransaction; derivationPath: string; contentWindow: Window;
}): Promise<SignTransactionResult> {
  const transaction = prepareTransaction(incoming);
  if (!incoming.customData?.paymasterParams) {
    return messageHandler.request({ id: nanoid(), method: 'signTransaction', params: { derivationPath, transaction } }, contentWindow);
  }
  const { authorizationList: _authorizationList, ...signable } = transaction;
  const raw = await messageHandler.request<string>({
    id: nanoid(), method: 'signTypedData_v4', params: { derivationPath, typedData: createTypedData(signable) },
  }, contentWindow);
  const parsed = ethers.Signature.from(raw);
  const signature = ethers.Signature.from({ r: parsed.r, s: parsed.s, v: parsed.v < 27 ? parsed.v + 27 : parsed.v }).serialized;
  return { serialized: serializePaymasterTx({ transaction: signable, signature }) };
}

export function signSolanaTransaction({ messageHandler, transaction, derivationPath, contentWindow }: {
  messageHandler: typeof hardwareMessageHandler; transaction: StringBase64; derivationPath: string; contentWindow: Window;
}): Promise<StringBase64> {
  return messageHandler.request({ id: nanoid(), method: 'solana_signTransaction', params: { derivationPath, transaction } }, contentWindow);
}

interface SignTransactionParams { transaction: IncomingTransaction; address: string; chain: Chain }
interface SolanaSignTransactionParams { transaction: StringBase64; address: string }
export interface SignTransactionHandle {
  signTransaction: (params: SignTransactionParams) => Promise<string>;
  solana_signTransaction: (params: SolanaSignTransactionParams) => Promise<string>;
}

export async function prepareForSignByLedger({ transaction, address, network }: {
  transaction: IncomingTransaction; address: string; network: NetworkInfo;
}) {
  const prepared = { ...transaction };
  if (prepared.nonce == null) {
    prepared.nonce = (await uiGetBestKnownTransactionCount({ address, network, defaultBlock: 'pending' })).value;
  }
  if (!prepared.chainId) {
    const chainId = Networks.getChainId(network);
    invariant(chainId, 'Unable to find chainId for transaction');
    prepared.chainId = chainId;
  }
  return prepared;
}

function ledgerWindow() {
  const controller = getLedgerIframeController();
  invariant(controller, 'Ledger iframe controller is not mounted. Render <TransactionSigner /> at the app root.');
  const target = controller.getContentWindow();
  invariant(target, 'Ledger iframe contentWindow is not available');
  return target;
}

export const HardwareSignTransaction = React.forwardRef(function HardwareSignTransaction({
  ecosystem, derivationPath, isSending, children, buttonTitle, bluetoothSupportEnabled,
  keyboardShortcutEnabled: _keyboardShortcutEnabled, buttonKind: _buttonKind,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  ecosystem: BlockchainType; derivationPath: string; isSending: boolean; buttonTitle?: React.ReactNode;
  buttonKind?: string; bluetoothSupportEnabled: boolean; keyboardShortcutEnabled: boolean;
}, ref: React.Ref<SignTransactionHandle>) {
  const signTransaction = async ({ transaction, address, chain }: SignTransactionParams) => {
    postLedgerSignParams({ ecosystem, supportBluetooth: bluetoothSupportEnabled });
    const network = await (await getNetworksStore()).fetchNetworkById(chain.toString());
    const prepared = await prepareForSignByLedger({ transaction, address, network });
    return (await signRegularOrPaymasterTx({ messageHandler: hardwareMessageHandler, transaction: prepared, derivationPath, contentWindow: ledgerWindow() })).serialized;
  };
  const solana_signTransaction = ({ transaction }: SolanaSignTransactionParams) => {
    postLedgerSignParams({ ecosystem, supportBluetooth: bluetoothSupportEnabled });
    return signSolanaTransaction({ messageHandler: hardwareMessageHandler, transaction, derivationPath, contentWindow: ledgerWindow() });
  };
  useImperativeHandle(ref, () => ({ signTransaction, solana_signTransaction }));
  return <button {...props} disabled={props.disabled || isSending}>{children ?? (isSending ? 'Sending' : buttonTitle ?? 'Sign with Ledger')}</button>;
});
