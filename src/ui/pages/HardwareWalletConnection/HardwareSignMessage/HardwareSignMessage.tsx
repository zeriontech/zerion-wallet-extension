import { nanoid } from 'nanoid';
import React, { useImperativeHandle, useRef } from 'react';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
import { invariant } from 'src/shared/invariant';
import { LedgerIframe } from 'src/ui/hardware-wallet/LedgerIframe';
import { hardwareMessageHandler } from '../shared/messageHandler';

export interface SignMessageHandle {
  personalSign: (message: string) => Promise<string>;
  signTypedData_v4: (typedData: string | TypedData) => Promise<string>;
  solana_signMessage: (messageHex: string) => Promise<string>;
}

export const HardwareSignMessage = React.forwardRef(function HardwareSignMessage({
  derivationPath, children, buttonTitle, ecosystem, bluetoothSupportEnabled, isSigning,
  buttonKind: _buttonKind, keyboardShortcutEnabled: _keyboardShortcutEnabled,
  legacySigning: _legacySigning, onLegacySigningChange: _onLegacySigningChange,
  showSigningSettings: _showSigningSettings, ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  derivationPath: string; isSigning: boolean; buttonTitle?: React.ReactNode; buttonKind?: string;
  ecosystem: BlockchainType; bluetoothSupportEnabled: boolean; keyboardShortcutEnabled: boolean;
  legacySigning?: boolean; onLegacySigningChange?: (value: boolean) => void; showSigningSettings?: boolean;
}, ref: React.Ref<SignMessageHandle>) {
  const iframe = useRef<HTMLIFrameElement | null>(null);
  const request = (method: string, value: Record<string, unknown>) => {
    invariant(iframe.current?.contentWindow, 'Iframe contentWindow is not available');
    return hardwareMessageHandler.request<string>({ id: nanoid(), method, params: { derivationPath, ...value } }, iframe.current.contentWindow);
  };
  useImperativeHandle(ref, () => ({
    personalSign: (message) => request('personalSign', { message }),
    signTypedData_v4: (typedData) => request('signTypedData_v4', { typedData }),
    solana_signMessage: (message) => request('solana_signMessage', { message }),
  }));
  return <><LedgerIframe ref={iframe} initialRoute="/signConnector" appSearchParams={new URLSearchParams({ ecosystem, supportBluetooth: String(bluetoothSupportEnabled) }).toString()} hidden /><button {...props} disabled={props.disabled || isSigning}>{children ?? buttonTitle ?? 'Sign with Ledger'}</button></>;
});
