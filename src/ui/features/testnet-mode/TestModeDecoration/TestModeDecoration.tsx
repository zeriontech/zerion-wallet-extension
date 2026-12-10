import React, { useId, useMemo, useRef } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { urlContext } from 'src/shared/UrlContext';
import { useStore } from 'src/shared/store/useStore';
import { useBodyStyle } from 'src/ui/components/Background/Background';
import { KeyboardShortcut } from 'src/ui/components/KeyboardShortcut';
import { BottomSheetDialog } from 'src/ui/ui-kit/ModalDialogs/BottomSheetDialog';
import { DialogTitle } from 'src/ui/ui-kit/ModalDialogs/DialogTitle';
import { HStack } from 'src/ui/ui-kit/HStack/HStack';
import { Spacer } from 'src/ui/ui-kit/Spacer';
import { TextLink } from 'src/ui/ui-kit/TextLink';
import { Toggle } from 'src/ui/ui-kit/Toggle';
import { UIText } from 'src/ui/ui-kit/UIText';
import { UnstyledButton } from 'src/ui/ui-kit/UnstyledButton';
import { usePreferences } from '../../preferences';
import { testnetModeStore } from '../store';

function Decoration() {
  const { preferences, setPreferences } = usePreferences();
  const enabled = Boolean(preferences?.testnetMode?.on);
  const { shortcutsDisabled } = useStore(testnetModeStore);
  const checkboxId = useId();
  const help = useRef<HTMLDialogElement | null>(null);
  const dialogWindow = urlContext.windowType === 'dialog';
  const sidepanel = urlContext.windowType === 'sidepanel';
  const visible = !dialogWindow || enabled;
  useBodyStyle(useMemo(() => ({ ['--technical-panel-bottom-height' as string]: '40px' }), []));
  useBodyStyle(useMemo(() => (visible ? { paddingBottom: '36px' } : {}), [visible]));
  if (!visible) return null;
  const setEnabled = (on: boolean) => setPreferences({ testnetMode: { on } });
  return (
    <>
      {!dialogWindow && !shortcutsDisabled && preferences?.testnetMode ? (
        <KeyboardShortcut combination="t" onKeyDown={() => setEnabled(!enabled)} />
      ) : null}
      <div
        style={{
          pointerEvents: 'none',
          position: 'fixed',
          width: 'var(--body-width)',
          maxWidth: 'var(--body-max-width)',
          inset: '0 auto 0 auto',
          zIndex: 'var(--over-layout-index)',
          display: 'grid',
          alignItems: 'end',
          padding: enabled ? (sidepanel ? 4 : '4px 4px 2px') : 0,
          borderRadius: 'var(--sidepanel-border-radius)',
          background: enabled
            ? 'linear-gradient(45deg, cyan, #003aff, #ff00e4, #00ffbc)'
            : undefined,
        }}
      >
        <div
          style={{
            pointerEvents: 'auto',
            backgroundColor: enabled ? 'var(--primary-200)' : 'var(--neutral-100)',
            border: '2px solid var(--neutral-300)',
            padding: 4,
          }}
        >
          <HStack gap={8} justifyContent="center" alignItems="center">
            <UIText kind="small/accent" color="var(--primary)" as="label" htmlFor={checkboxId}>
              {dialogWindow ? 'Testnets' : 'Testnet Mode'}
            </UIText>
            {!dialogWindow ? (
              <Toggle
                id={checkboxId}
                checked={enabled}
                onChange={(event) => setEnabled(event.currentTarget.checked)}
              />
            ) : null}
            {!dialogWindow ? (
              <UnstyledButton
                title="What is Testnet Mode?"
                onClick={() => help.current?.showModal()}
              >
                ?
              </UnstyledButton>
            ) : null}
          </HStack>
        </div>
      </div>
      <BottomSheetDialog ref={help} style={{ height: 'min-content' }}>
        <DialogTitle
          alignTitle="start"
          title={<UIText kind="headline/h3">Testnet Mode</UIText>}
          closeKind="icon"
        />
        <Spacer height={16} />
        <UIText kind="small/regular">
          Testnet Mode allows you to access test networks. To disable the Testnet Mode switch, go to{' '}
          <TextLink to="/settings/developer-tools" onClick={() => help.current?.close()}>
            Settings → Developer Tools
          </TextLink>
          , or{' '}
          <UnstyledButton onClick={() => setPreferences({ testnetMode: null })}>
            Disable it now completely.
          </UnstyledButton>
        </UIText>
      </BottomSheetDialog>
    </>
  );
}

export function TestModeDecoration() {
  const { pathname } = useLocation();
  return matchPath('/connect-hardware-wallet/*', pathname) ? null : <Decoration />;
}
