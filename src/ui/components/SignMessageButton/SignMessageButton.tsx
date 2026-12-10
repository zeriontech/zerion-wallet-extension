import React, { useImperativeHandle, useState } from 'react';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import type { MessageContextParams } from 'src/shared/types/SignatureContextParams';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import { walletPort } from 'src/ui/shared/channels';

type PersonalSignParams = MessageContextParams & { params: [string] };
type SignTypedDataParams = MessageContextParams & { typedData: string | TypedData };
type SolanaSignMessageParams = MessageContextParams & { messageHex: string };
export interface SignMsgBtnHandle {
  signMessage(params: SolanaSignMessageParams): Promise<string>;
  personalSign(params: PersonalSignParams): Promise<string>;
  signTypedData_v4(params: SignTypedDataParams): Promise<string>;
}

export const SignMessageButton = React.forwardRef(function SignMessageButton({ children, buttonTitle, onClick, holdToSign, disabled, wallet: _wallet, buttonKind: _buttonKind, bluetoothSupportEnabled: _bluetoothSupportEnabled, keyboardShortcutEnabled: _keyboardShortcutEnabled, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  wallet: ExternallyOwnedAccount; buttonTitle?: React.ReactNode; buttonKind?: string; holdToSign: boolean | null;
  bluetoothSupportEnabled: boolean | null; keyboardShortcutEnabled?: boolean | null;
}, ref: React.Ref<SignMsgBtnHandle>) {
  const [busy, setBusy] = useState(false);
  const wrap = async <T,>(task: () => Promise<T>) => { setBusy(true); try { return await task(); } finally { setBusy(false); } };
  useImperativeHandle(ref, () => ({
    personalSign: (params) => wrap(() => walletPort.request('personalSign', params) as Promise<string>),
    signTypedData_v4: ({ typedData, ...typedDataContext }) => wrap(() => walletPort.request('signTypedData_v4', { typedData, typedDataContext }) as Promise<string>),
    signMessage: (params) => wrap(async () => (await walletPort.request('solana_signMessage', params) as { signatureSerialized: string }).signatureSerialized),
  }));
  return <button {...props} type="button" disabled={disabled || busy} onClick={onClick}>{busy ? 'Signing...' : children ?? `${holdToSign ? 'Hold to ' : ''}${buttonTitle || 'Sign'}`}</button>;
});
