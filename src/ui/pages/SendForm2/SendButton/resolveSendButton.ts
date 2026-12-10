import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import type { SendFormState2 } from '../types';
import type { SendSlotButton } from '../resolveSendSlot';
import { isAmountEntered } from '../shared/amount';
import { isPositiveIntegerAmount } from '../shared/nftRequestAmount';

interface ResolveSendButtonInput {
  formState: SendFormState2;
  transaction: MultichainTransaction | null;
  state: 'idle' | 'simulating';
  simulated: boolean;
  signing: boolean;
  isPreparingTransaction: boolean;
  slotButton: SendSlotButton;
  exceedsBalance: boolean;
}

const missingAmount = (state: SendFormState2) =>
  state.nftId
    ? !isPositiveIntegerAmount(state.nftAmount)
    : !isAmountEntered(state.inputAmount);

export function resolveSendButton(input: ResolveSendButtonInput): {
  label: string;
  disabled: boolean;
} {
  const { formState, transaction } = input;
  let label = 'Send Now';
  if (input.state === 'simulating') label = 'Verifying Transaction';
  else if (input.simulated) label = 'Confirm Send';
  else if (!formState.inputFungibleId && !formState.nftId) label = 'Select Token';
  else if (missingAmount(formState)) label = 'Enter an Amount';
  else if (input.exceedsBalance) label = 'Insufficient balance';
  else if (input.isPreparingTransaction && !transaction) label = 'Preparing Transaction';

  const disabled = input.signing || input.state === 'simulating' || (!input.simulated && (
    (!formState.inputFungibleId && !formState.nftId) ||
    missingAmount(formState) ||
    input.exceedsBalance ||
    input.slotButton === 'send-disabled' ||
    !transaction
  ));
  return { label, disabled };
}
