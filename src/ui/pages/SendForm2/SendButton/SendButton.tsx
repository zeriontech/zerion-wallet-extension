import React from 'react';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import type { SimulationResult } from 'src/ui/shared/requests/useSimulateTransactions';
import type { SendSlotButton } from '../resolveSendSlot';
import type { SendFormState2 } from '../types';
import { resolveSendButton } from './resolveSendButton';
import { useSendSimulation } from './useSendSimulation';

export function SendButton({
  address, formState, transaction, simulated, signing, isPreparingTransaction,
  slotButton, exceedsBalance, onSimulationCompleted, onSign, dangerTitle, onCancel,
}: {
  address: string;
  formState: SendFormState2;
  transaction: MultichainTransaction | null;
  simulated: boolean;
  signing: boolean;
  isPreparingTransaction: boolean;
  slotButton: SendSlotButton;
  exceedsBalance: boolean;
  onSimulationCompleted: (result: SimulationResult, transaction: MultichainTransaction) => void;
  onSign: () => void;
  dangerTitle?: string;
  onCancel: () => void;
}) {
  const { state, fire } = useSendSimulation({ address, transaction, simulated, onSimulationCompleted, onSign });
  const button = resolveSendButton({ formState, transaction, state, simulated, signing, isPreparingTransaction, slotButton, exceedsBalance });
  return <div>
    <button type="button" disabled={button.disabled} onClick={fire}>{dangerTitle && !button.disabled ? dangerTitle : button.label}</button>
    {dangerTitle ? <button type="button" onClick={onCancel}>Cancel</button> : null}
  </div>;
}
