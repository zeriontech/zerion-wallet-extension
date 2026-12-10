import React, { useCallback, useEffect, useRef, useState } from 'react';
import { invariant } from 'src/shared/invariant';
import { isObj } from 'src/shared/isObj';
import { walletPort } from 'src/ui/shared/channels';
import { queryClient } from 'src/ui/shared/requests/queryClient';
import { useWindowSizeStore } from 'src/ui/shared/useWindowSizeStore';
import { BottomSheetDialog } from 'src/ui/ui-kit/ModalDialogs/BottomSheetDialog';
import { WebAppMessageHandler } from '../referral-program/WebAppMessageHandler';
import { emitter } from './events';

function ChallengeDialog() {
  const { innerWidth } = useWindowSizeStore();
  const ref = useRef<HTMLDialogElement | null>(null);
  useEffect(() => ref.current?.showModal(), []);
  const receiveToken = useCallback((params: unknown) => {
    invariant(
      isObj(params) && typeof params.token === 'string',
      'Got invalid payload from set-turnstile-token web app message',
    );
    ref.current?.close();
    queryClient.refetchQueries();
    emitter.emit('turnstileClosed');
  }, []);
  return (
    <BottomSheetDialog
      ref={ref}
      height="fit-content"
      closeOnClickOutside={false}
      containerStyle={{ backgroundColor: 'var(--z-index-0)' }}
    >
      <WebAppMessageHandler
        pathname="/turnstile.html"
        callbackName="set-turnstile-token"
        callbackFn={receiveToken}
        hidden={false}
        style={{
          width: innerWidth - 32,
          maxWidth: 'calc(var(--sheet-dialog-max-width) - 32px)',
          height: 88,
          border: 'none',
          colorScheme: 'auto',
        }}
      />
    </BottomSheetDialog>
  );
}

export function TurnstileTokenHandler() {
  const [open, setOpen] = useState(false);
  useEffect(
    () =>
      emitter.on('openTurnstile', () => {
        setOpen(true);
        walletPort.request('trackUiEvent', { name: 'cloudflareChallengeIssued' });
      }),
    [],
  );
  useEffect(() => emitter.on('turnstileClosed', () => setOpen(false)), []);
  return open ? <ChallengeDialog /> : null;
}
