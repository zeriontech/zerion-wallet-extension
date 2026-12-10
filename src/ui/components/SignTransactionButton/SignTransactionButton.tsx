import React, { useImperativeHandle, useState } from 'react';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import type { TransactionContextParams } from 'src/shared/types/SignatureContextParams';
import type { SignTransactionResult } from 'src/shared/types/SignTransactionResult';
import type { StringBase64 } from 'src/shared/types/StringBase64';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import { walletPort } from 'src/ui/shared/channels';

type SendTxParams = TransactionContextParams & { transaction: MultichainTransaction };
type SignAllTransactionsParams = TransactionContextParams & { transaction: { solana: StringBase64[] } };
export interface SendTxBtnHandle {
  sendTransaction(params: SendTxParams): Promise<SignTransactionResult>;
  signAllTransactions(params: SignAllTransactionsParams): Promise<SignTransactionResult>;
}

export const SignTransactionButton = React.forwardRef(function SignTransactionButton({ children, buttonTitle, onClick, isLoading, holdToSign, disabled, wallet: _wallet, buttonKind: _buttonKind, bluetoothSupportEnabled: _bluetoothSupportEnabled, keyboardShortcutEnabled: _keyboardShortcutEnabled, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  wallet: ExternallyOwnedAccount; buttonTitle?: React.ReactNode; buttonKind?: string; isLoading?: boolean;
  holdToSign: boolean | null; bluetoothSupportEnabled: boolean | null; keyboardShortcutEnabled?: boolean | null;
}, ref: React.Ref<SendTxBtnHandle>) {
  const [busy, setBusy] = useState(false);
  const wrap = async <T,>(task: () => Promise<T>) => { setBusy(true); try { return await task(); } finally { setBusy(false); } };
  useImperativeHandle(ref, () => ({
    sendTransaction: ({ transaction, ...context }) => wrap(async () => transaction.evm
      ? { evm: await walletPort.request('signAndSendTransaction', [transaction.evm, context]) }
      : { solana: await walletPort.request(context.method === 'signTransaction' ? 'solana_signTransaction' : 'solana_signAndSendTransaction', { transaction: transaction.solana, params: context }) } as SignTransactionResult),
    signAllTransactions: ({ transaction, ...params }) => wrap(async () => ({ solana: await walletPort.request('solana_signAllTransactions', { transactions: transaction.solana, params }) }) as SignTransactionResult),
  }));
  const loading = busy || isLoading;
  return <button {...props} type="button" disabled={disabled || loading} onClick={onClick}>{loading ? 'Sending...' : children ?? `${holdToSign ? 'Hold to ' : ''}${buttonTitle || 'Confirm'}`}</button>;
});
