import { useMutation } from '@tanstack/react-query';
import React, { useEffect, useRef, useState } from 'react';
import { INTERNAL_ORIGIN } from 'src/background/constants';
import { useStore } from 'src/shared/store/useStore';
import { isDeviceAccount } from 'src/shared/types/validators';
import { getAddressType } from 'src/shared/wallet/classifiers';
import { useGlobalPreferences } from 'src/ui/features/preferences/usePreferences';
import { HardwareSignMessage } from 'src/ui/pages/HardwareWalletConnection/HardwareSignMessage';
import type { SignMessageHandle } from 'src/ui/pages/HardwareWalletConnection/HardwareSignMessage';
import { walletPort } from 'src/ui/shared/channels';
import { Button } from 'src/ui/ui-kit/Button';
import { HStack } from 'src/ui/ui-kit/HStack';
import { Dialog2 } from 'src/ui/ui-kit/ModalDialogs/Dialog2';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';
import { signDismissMessage, type DismissSigner } from './dismissPendingAction';
import {
  closePendingActionDialog,
  pendingActionDialogStore,
  type PendingActionDialogState,
} from './pendingActionDialogStore';

type DismissDialog = Extract<PendingActionDialogState, { kind: 'dismiss' }>;

function DismissContent({ dialog }: { dialog: DismissDialog }) {
  const { item, message, wallet, resolve, reject } = dialog;
  const { globalPreferences } = useGlobalPreferences();
  const hardware = isDeviceAccount(wallet) ? wallet : null;
  const hardwareRef = useRef<SignMessageHandle | null>(null);
  const ecosystem = getAddressType(item.address);
  const mutation = useMutation({
    mutationFn: () => {
      const signer: DismissSigner = hardware
        ? {
            kind: 'ledger',
            ecosystem,
            personalSign(value) {
              if (!hardwareRef.current) throw new Error('HardwareSignMessage must be mounted');
              return hardwareRef.current.personalSign(value);
            },
            solana_signMessage(value) {
              if (!hardwareRef.current) throw new Error('HardwareSignMessage must be mounted');
              return hardwareRef.current.solana_signMessage(value);
            },
          }
        : {
            kind: 'software',
            ecosystem,
            signMessage: (params) => walletPort.request('signMessage', params),
            solanaSignMessageWithAddress: (params) =>
              walletPort.request('solana_signMessageWithAddress', params),
          };
      return signDismissMessage({
        signer,
        address: item.address,
        message,
        messageContextParams: { initiator: INTERNAL_ORIGIN, clientScope: 'History' },
      });
    },
    onSuccess: resolve,
    onError(error) {
      if (error instanceof Error && error.message === 'Signature denied by user') resolve(null);
      else reject(error);
    },
  });
  return (
    <VStack gap={16} style={{ padding: '0 16px 24px' }}>
      <UIText kind="body/regular" color="var(--neutral-700)">
        {item.type.displayValue} will be removed from your pending transactions. You will sign a
        message, which sends no transaction and costs no fee.
      </UIText>
      {hardware ? (
        <HardwareSignMessage
          ref={hardwareRef}
          derivationPath={hardware.derivationPath}
          ecosystem={ecosystem}
          isSigning={mutation.isLoading}
          buttonTitle="Hide with Ledger"
          bluetoothSupportEnabled={Boolean(globalPreferences?.bluetoothSupportEnabled)}
          keyboardShortcutEnabled={false}
          showSigningSettings={false}
          onClick={() => mutation.mutate()}
        />
      ) : (
        <Button kind="primary" disabled={mutation.isLoading} onClick={() => mutation.mutate()}>
          {mutation.isLoading ? 'Signing…' : 'Hide'}
        </Button>
      )}
      <Button kind="regular" onClick={() => resolve(null)}>Cancel</Button>
    </VStack>
  );
}

export function PendingActionDialogs() {
  const dialog = useStore(pendingActionDialogStore);
  const [visible, setVisible] = useState(dialog);
  useEffect(() => {
    if (dialog) setVisible(dialog);
  }, [dialog]);
  return (
    <>
      <Dialog2
        open={dialog?.kind === 'review'}
        onClose={() => dialog?.kind === 'review' && dialog.resolve(false)}
        title="Review Transaction"
        size="content"
        autoFocusInput={false}
      >
        {visible?.kind === 'review' ? (
          <VStack gap={16} style={{ padding: '0 16px 24px' }}>
            <UIText kind="body/regular">{visible.request.item.type.displayValue}</UIText>
            <HStack gap={8} style={{ gridTemplateColumns: '1fr 1fr' }}>
              <Button kind="regular" onClick={() => visible.resolve(false)}>Cancel</Button>
              <Button kind="primary" onClick={() => visible.resolve(true)}>Confirm</Button>
            </HStack>
          </VStack>
        ) : null}
      </Dialog2>
      <Dialog2
        open={dialog?.kind === 'dismiss'}
        onClose={() => dialog?.kind === 'dismiss' && dialog.resolve(null)}
        title="Hide Transaction"
        size="content"
        autoFocusInput={false}
      >
        {visible?.kind === 'dismiss' ? <DismissContent dialog={visible} /> : null}
      </Dialog2>
      <Dialog2
        open={dialog?.kind === 'error'}
        onClose={closePendingActionDialog}
        title={visible?.kind === 'error' ? visible.title : undefined}
        size="content"
        autoFocusInput={false}
      >
        {visible?.kind === 'error' ? (
          <VStack gap={16} style={{ padding: '0 16px 24px' }}>
            <UIText kind="small/regular" color="var(--negative-500)">{visible.message}</UIText>
            <Button kind="regular" onClick={closePendingActionDialog}>Close</Button>
          </VStack>
        ) : null}
      </Dialog2>
    </>
  );
}
