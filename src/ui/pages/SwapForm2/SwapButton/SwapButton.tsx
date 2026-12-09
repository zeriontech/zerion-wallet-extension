import React, { useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMutation } from '@tanstack/react-query';
import type { Quote2 } from 'src/shared/types/Quote';
import { isIntentQuote } from 'src/shared/types/Quote';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import { useCurrency } from 'src/modules/currency/useCurrency';
import { getPreferences } from 'src/ui/features/preferences/usePreferences';
import { applySimulationPatch } from 'src/ui/features/dev-menu/applySimulationPatch';
import { devMenuStore } from 'src/ui/features/dev-menu/store';
import type { QuotesData } from 'src/ui/shared/requests/useQuotes';
import { useReadonlyReceiverGate } from 'src/ui/components/ReadonlyReceiverDialog';
import { useSwapButtonOnboardingGate } from '../SwapButtonOnboardingDialog/useSwapButtonOnboardingGate';
import type { SwapFormState2 } from '../types';
import { isDisabled, resolveLabel, resolveLinkTarget } from './resolveSwapButtonState';
import {
  DangerSignButton,
  RegularSignButton,
  type ButtonState,
} from 'src/ui/components/HoldToSignButton';
import { simulateSwapQuote, type SimulationResult } from './simulateSwapQuote';
import { isSimulationCurrent, type SimulationSnapshot } from './simulationSnapshot';
import { Button } from 'src/ui/ui-kit/Button';
import { UnstyledLink } from 'src/ui/ui-kit/UnstyledLink';

export type { SimulationResult };
function useSimulation({
  address,
  formState,
  quote,
  quotesQuery,
  transactions,
  simulation,
  signing,
  isCrossEcosystem,
  receiverEcosystemMismatch,
  isCrossChain,
  onSimulationCompleted,
  onSign,
}: {
  address: string;
  formState: SwapFormState2;
  quote: Quote2 | null;
  quotesQuery: QuotesData<Quote2>;
  transactions: MultichainTransaction[];
  simulation: SimulationSnapshot | null;
  signing: boolean;
  isCrossEcosystem: boolean;
  receiverEcosystemMismatch: boolean;
  isCrossChain: boolean;
  onSimulationCompleted: (
    result: SimulationResult,
    simulatedInput: { quote: Quote2; transactions: MultichainTransaction[] },
  ) => void;
  onSign: () => void;
}) {
  const { currency } = useCurrency();

  // The only simulation the UI may reuse. A refreshed quote or rebuilt
  // transactions make it stale by construction (see simulationSnapshot.ts).
  const currentSimulation = isSimulationCurrent(simulation, { quote, transactions });

  const simulationMutation = useMutation({
    mutationFn: async ({ txs, quote }: { txs: MultichainTransaction[]; quote: Quote2 }) => {
      const preferences = await getPreferences();
      return simulateSwapQuote({
        address,
        chain: formState.inputChain,
        quote,
        transactions: txs,
        currency,
        origin: 'https://app.zerion.io',
        source: preferences?.testnetMode?.on ? 'testnet' : 'mainnet',
      });
    },
    onSettled: (data, _error, variables) => {
      const patched = applySimulationPatch(data, devMenuStore.getState());
      onSimulationCompleted(patched ?? null, {
        quote: variables.quote,
        transactions: variables.txs,
      });
    },
  });

  const state: ButtonState = simulationMutation.isLoading ? 'simulating' : 'idle';

  const fire = useCallback(() => {
    if (currentSimulation) {
      onSign();
      return;
    }
    // No current simulation for these inputs (never simulated, or the quote /
    // transactions were replaced): simulate now instead of signing stale data.
    if (!quote) return;
    if (transactions.length === 0 && !isIntentQuote(quote)) return;
    simulationMutation.mutate({ txs: transactions, quote });
  }, [currentSimulation, onSign, quote, transactions, simulationMutation]);

  const label = resolveLabel({
    formState,
    quote,
    quotesQuery,
    state,
    simulated: currentSimulation,
    isCrossEcosystem,
    receiverEcosystemMismatch,
    isCrossChain,
  });
  const disabled = isDisabled({
    quote,
    formState,
    state,
    signing,
    isCrossEcosystem,
    receiverEcosystemMismatch,
  });

  return { state, fire, label, disabled };
}

export function SwapButton({
  address,
  formState,
  quote,
  quotesQuery,
  transactions,
  simulation,
  signing,
  isCrossEcosystem,
  receiverEcosystemMismatch,
  isCrossChain,
  onSimulationCompleted,
  onSign,
  dangerTitle,
  onCancel,
}: {
  address: string;
  formState: SwapFormState2;
  quote: Quote2 | null;
  quotesQuery: QuotesData<Quote2>;
  transactions: MultichainTransaction[];
  simulation: SimulationSnapshot | null;
  signing: boolean;
  isCrossEcosystem: boolean;
  receiverEcosystemMismatch: boolean;
  isCrossChain: boolean;
  onSimulationCompleted: (
    result: SimulationResult,
    simulatedInput: { quote: Quote2; transactions: MultichainTransaction[] },
  ) => void;
  onSign: () => void;
  dangerTitle?: string;
  onCancel: () => void;
}) {
  const { state, fire, label, disabled } = useSimulation({
    address,
    formState,
    quote,
    quotesQuery,
    transactions,
    simulation,
    signing,
    isCrossEcosystem,
    receiverEcosystemMismatch,
    isCrossChain,
    onSimulationCompleted,
    onSign,
  });

  const simulated = isSimulationCurrent(simulation, { quote, transactions });
  const { guardedFire: readonlyGuardedFire, dialog: readonlyReceiverDialog } =
    useReadonlyReceiverGate({ to: formState.to, fire });
  const { guardedFire: onboardingGuardedFire, dialog: onboardingDialog } =
    useSwapButtonOnboardingGate({ fire: readonlyGuardedFire, simulated });
  const effectiveFire = simulated ? fire : onboardingGuardedFire;

  const isDanger = Boolean(dangerTitle) && (state === 'simulating' || !disabled);
  const linkTarget = disabled ? null : resolveLinkTarget(quote);

  return (
    <>
      {readonlyReceiverDialog}
      {onboardingDialog}
      <AnimatePresence mode="popLayout" initial={false}>
        {isDanger ? (
          <motion.div
            key="danger"
            transition={{ duration: 0.2 }}
            initial={{ opacity: 0, y: 30, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -30, filter: 'blur(4px)' }}
          >
            <DangerSignButton
              state={state}
              fire={effectiveFire}
              dangerTitle={dangerTitle as string}
              onCancel={onCancel}
            />
          </motion.div>
        ) : (
          <motion.div
            key="regular"
            transition={{ duration: 0.2 }}
            initial={{ opacity: 0, y: 30, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -30, filter: 'blur(4px)' }}
          >
            {linkTarget ? (
              <Button
                kind="primary"
                as={UnstyledLink}
                to={linkTarget}
                style={{
                  width: '100%',
                  height: 52,
                  borderRadius: 16,
                  paddingInline: 24,
                }}
              >
                {label}
              </Button>
            ) : (
              <RegularSignButton
                state={state}
                fire={effectiveFire}
                label={label}
                disabled={disabled}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
