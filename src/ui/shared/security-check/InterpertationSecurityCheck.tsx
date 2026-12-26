import React, { useMemo, useRef } from 'react';
import { Content } from 'src/shared/react-area';
import { DelayedRender } from 'src/ui/components/DelayedRender';
import { PortalToRootNode } from 'src/ui/components/PortalToRootNode';
import { TransactionWarning } from 'src/ui/pages/SendTransaction/TransactionWarnings/TransactionWarning';
import { Button } from 'src/ui/ui-kit/Button';
import { BottomSheetDialog } from 'src/ui/ui-kit/ModalDialogs/BottomSheetDialog';
import { DialogButtonValue } from 'src/ui/ui-kit/ModalDialogs/DialogTitle';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';
import { ZStack } from 'src/ui/ui-kit/ZStack';
import ShieldIcon from 'jsx:src/ui/assets/shield-filled.svg';
import WarningIcon from 'jsx:src/ui/assets/warning-triangle.svg';
import type {
  InterpretResponse,
  Warning,
  WarningSeverity,
} from 'src/modules/zerion-api/requests/wallet-simulate-transaction';
import { SecurityStatusButton } from './SecurityStatusButton';
import { WarningList } from './WarningList';
import type { InterpretationMode } from './warningPresentation';
import { getInterpretationMode, getSecurityCheckView } from './warningPresentation';

const WarningSeverityPriority: Record<WarningSeverity, number> = {
  Gray: 0,
  Yellow: 1,
  Orange: 2,
  Red: 3,
};

function warningComparator(a: Warning, b: Warning) {
  // We have fallback value here in case backend introduces new severity value
  return (WarningSeverityPriority[b.severity] || 0) - (WarningSeverityPriority[a.severity] || 0);
}

function sortWarnings(warnings?: Warning[]) {
  if (!warnings) {
    return null;
  }
  return warnings.sort(warningComparator);
}

export function hasCriticalWarning(warnings?: Warning[] | null) {
  if (!warnings) {
    return false;
  }
  const severity = sortWarnings(warnings)?.at(0)?.severity;
  return severity === 'Red' || severity === 'Orange';
}

const ERROR_MESSAGE =
  'We were unable to simulate the transaction or complete all security checks. Please proceed with caution.';
const NOT_CHECKED_MESSAGE =
  'Security checks are not available for this request, so it was not checked for risks. Please proceed with caution.';

function InterpretationDescritionDialog({ mode }: { mode: InterpretationMode }) {
  if (mode === 'loading') {
    return (
      <VStack
        gap={32}
        style={{
          padding: '16px 16px 24px',
          position: 'relative',
          background: 'linear-gradient(111deg, var(--neutral-100) 0%, var(--neutral-200) 100%)',
        }}
      >
        <VStack gap={16} style={{ position: 'relative' }}>
          <UIText kind="headline/h3">Transaction Analysis</UIText>
          <UIText kind="body/regular">
            We simulate your transaction behavior to preview the exact outcome, identify risks, and
            protect your funds before signing and executing onchain.
          </UIText>
          <UIText kind="body/regular">Security checks are powered by Blockaid.</UIText>
        </VStack>
        <form method="dialog" onSubmit={(event) => event.stopPropagation()}>
          <Button value={DialogButtonValue.cancel} kind="primary" style={{ width: '100%' }}>
            Close
          </Button>
        </form>
      </VStack>
    );
  }
  if (mode === 'error' || mode === 'notChecked') {
    return (
      <VStack
        gap={32}
        style={{
          padding: '16px 16px 24px',
          position: 'relative',
          background: 'linear-gradient(111deg, var(--primary-100) 0%, var(--primary-200) 100%)',
        }}
      >
        <WarningIcon
          style={{
            position: 'absolute',
            top: -50,
            right: -70,
            width: 200,
            height: 200,
            opacity: 0.1,
            color: 'var(--primary-400)',
          }}
        />
        <VStack gap={16} style={{ position: 'relative' }}>
          <UIText kind="headline/h3">{mode === 'error' ? 'Unverified' : 'Not checked'}</UIText>
          <UIText kind="body/regular">
            {mode === 'error' ? ERROR_MESSAGE : NOT_CHECKED_MESSAGE}
          </UIText>
          <UIText kind="body/regular">Security checks are powered by Blockaid.</UIText>
        </VStack>
        <form method="dialog" onSubmit={(event) => event.stopPropagation()}>
          <Button value={DialogButtonValue.cancel} kind="primary" style={{ width: '100%' }}>
            Close
          </Button>
        </form>
      </VStack>
    );
  }

  return (
    <VStack
      gap={32}
      style={{
        padding: '16px 16px 24px',
        position: 'relative',
        background: 'linear-gradient(111deg, var(--positive-100) 0%, var(--positive-200) 100%)',
      }}
    >
      <ShieldIcon
        style={{
          position: 'absolute',
          top: -100,
          right: -90,
          width: 300,
          height: 300,
          opacity: 0.1,
          color: 'var(--positive-400)',
        }}
      />
      <VStack gap={16} style={{ position: 'relative' }}>
        <UIText kind="headline/h3">No Risks Found</UIText>
        <UIText kind="body/regular">
          Our simulation found no security issues. However, it is always crucial to double-check and
          proceed with caution.
        </UIText>
        <UIText kind="body/regular">Security checks are powered by Blockaid.</UIText>
      </VStack>
      <form method="dialog" onSubmit={(event) => event.stopPropagation()}>
        <Button value={DialogButtonValue.cancel} kind="primary" style={{ width: '100%' }}>
          Close
        </Button>
      </form>
    </VStack>
  );
}

export function InterpretationSecurityCheck({
  interpretQuery,
  interpretation,
}: {
  interpretation: InterpretResponse | null | undefined;
  interpretQuery: {
    isInitialLoading: boolean;
    isFetching: boolean;
    isError: boolean;
  };
}) {
  const loadingDialogRef = useRef<HTMLDialogElement | null>(null);
  const errorDialogRef = useRef<HTMLDialogElement | null>(null);
  const notCheckedDialogRef = useRef<HTMLDialogElement | null>(null);
  const successDialogRef = useRef<HTMLDialogElement | null>(null);
  const mode = getInterpretationMode({
    interpretQuery,
    hasInterpretation: interpretation != null,
  });

  const warnings = useMemo(() => sortWarnings(interpretation?.data.warnings), [interpretation]);
  const warningSeverity = warnings?.at(0)?.severity;
  const securityCheckView = getSecurityCheckView(mode, warningSeverity);

  return (
    <>
      <div style={{ position: 'relative' }}>
        <SecurityStatusButton
          kind={securityCheckView.kind}
          size="small"
          onClick={
            securityCheckView.dialog === 'loading'
              ? () => loadingDialogRef.current?.showModal()
              : securityCheckView.dialog === 'error'
                ? () => errorDialogRef.current?.showModal()
                : securityCheckView.dialog === 'success'
                  ? () => successDialogRef.current?.showModal()
                  : securityCheckView.dialog === 'notChecked'
                    ? () => notCheckedDialogRef.current?.showModal()
                    : undefined
          }
          title={securityCheckView.title}
        />
        {mode === 'loading' ? (
          <ZStack
            hideLowerElements={true}
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              whiteSpace: 'nowrap',
              textAlign: 'left',
            }}
          >
            <DelayedRender delay={11000}>
              <span style={{ color: 'var(--black)' }}>(Going to give up soon...)</span>
            </DelayedRender>
            <DelayedRender delay={6000}>
              <span style={{ color: 'var(--black)' }}>
                (Request is taking longer than usual...)
              </span>
            </DelayedRender>
          </ZStack>
        ) : null}
      </div>

      <PortalToRootNode>
        <BottomSheetDialog
          ref={loadingDialogRef}
          height="fit-content"
          containerStyle={{ padding: 0, overflow: 'hidden' }}
        >
          <InterpretationDescritionDialog mode="loading" />
        </BottomSheetDialog>
      </PortalToRootNode>
      <PortalToRootNode>
        <BottomSheetDialog
          ref={errorDialogRef}
          height="fit-content"
          containerStyle={{ padding: 0, overflow: 'hidden' }}
        >
          <InterpretationDescritionDialog mode="error" />
        </BottomSheetDialog>
      </PortalToRootNode>
      <PortalToRootNode>
        <BottomSheetDialog
          ref={notCheckedDialogRef}
          height="fit-content"
          containerStyle={{ padding: 0, overflow: 'hidden' }}
        >
          <InterpretationDescritionDialog mode="notChecked" />
        </BottomSheetDialog>
      </PortalToRootNode>
      <PortalToRootNode>
        <BottomSheetDialog
          ref={successDialogRef}
          height="fit-content"
          containerStyle={{ padding: 0, overflow: 'hidden' }}
        >
          <InterpretationDescritionDialog mode="success" />
        </BottomSheetDialog>
      </PortalToRootNode>
      <Content name="transaction-warning-section">
        {warnings?.length && (mode !== 'error' || warningSeverity !== 'Gray') ? (
          <WarningList warnings={warnings} />
        ) : mode === 'error' ? (
          <TransactionWarning message={ERROR_MESSAGE} />
        ) : mode === 'notChecked' ? (
          <TransactionWarning message={NOT_CHECKED_MESSAGE} />
        ) : null}
      </Content>
    </>
  );
}
