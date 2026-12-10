import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import type { Quote2 } from 'src/shared/types/Quote';
import type { SignTransactionResult } from 'src/shared/types/SignTransactionResult';
import type { TransactionContextParams } from 'src/shared/types/SignatureContextParams';
import type { StringBase64 } from 'src/shared/types/StringBase64';
import type { ExpectedIntentSigning } from 'src/ui/shared/forms/trading/intentTypedData';

export type SendTxParams = TransactionContextParams & { transaction: MultichainTransaction };
export type SignAllTransactionsParams = TransactionContextParams & {
  transaction: { solana: StringBase64[] };
};
export type OrderStepParams = TransactionContextParams & {
  quote: Quote2;
  outputChain: string | null;
  expected: ExpectedIntentSigning | null;
};
export type OrderStepResult = { order: { orderId: string } };
export type StepResult = SignTransactionResult | OrderStepResult;

type Asset = { symbol: string; iconUrl: string | null };
type Chain = { iconUrl: string | null };
type ViewBase = { explorerUrlTemplate?: string | null };
export type ToasterView = ViewBase &
  (
    | { kind: 'approve'; token: Asset; chain: Chain }
    | { kind: 'swap' | 'bridge'; sent: Asset; received: Asset; receivedChain: Chain }
    | {
        kind: 'send';
        token: Asset;
        chain: Chain;
        recipient: { address: string; name?: string };
        isNft?: boolean;
      }
  );

export type SignStep =
  | { kind: 'send'; params: SendTxParams; toaster?: ToasterView }
  | { kind: 'signAll'; params: SignAllTransactionsParams; toaster?: ToasterView }
  | { kind: 'order'; params: OrderStepParams; toaster?: ToasterView };

export type QueueUiOptions = {
  holdToSign: boolean | null;
  bluetoothSupportEnabled: boolean | null;
  keyboardShortcutEnabled?: boolean | null;
};
export type QueueEvent =
  | { type: 'step-start' | 'step-signing'; index: number }
  | { type: 'step-pending'; index: number; txHash: string }
  | { type: 'step-order-placed'; index: number; orderId: string }
  | { type: 'step-success'; index: number; result: StepResult }
  | { type: 'step-error'; index: number; error: Error }
  | { type: 'queue-done'; results: StepResult[] }
  | { type: 'queue-aborted'; reason: 'user-dismissed' | 'error'; index: number };
export type SignTransactionsOptions = QueueUiOptions & {
  wallet: ExternallyOwnedAccount;
  signal?: AbortSignal;
  onEvent?: (event: QueueEvent) => void;
};
export type QueueRunStatus =
  | { state: 'pending' }
  | { state: 'running'; currentStep: number }
  | { state: 'done'; results: StepResult[] }
  | { state: 'error'; failedAt: number; error: Error }
  | { state: 'aborted'; abortedAt: number };
export type QueueStatus = { queueId: string; totalSteps: number; run: QueueRunStatus };
