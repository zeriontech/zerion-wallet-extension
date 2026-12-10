import { Store } from 'src/shared/store/store';
import type { PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import type { PendingSignReviewRequest } from './signPendingAction';

export type PendingActionDialogState =
  | { kind: 'review'; request: PendingSignReviewRequest; resolve(confirmed: boolean): void }
  | { kind: 'dismiss'; item: PendingAction; message: string; wallet: ExternallyOwnedAccount; resolve(signature: string | null): void; reject(error: unknown): void }
  | { kind: 'error'; title: string; message: string };

export const pendingActionDialogStore = new Store<PendingActionDialogState | null>(null);

function show<T>(signal: AbortSignal, abortedValue: T, build: (
  resolve: (value: T) => void,
  reject: (error: unknown) => void,
) => PendingActionDialogState): Promise<T> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { resolve(abortedValue); return; }
    let done = false;
    let state: PendingActionDialogState;
    const settle = (callback: () => void) => {
      if (done) return;
      done = true;
      if (pendingActionDialogStore.getState() === state) pendingActionDialogStore.setState(null);
      callback();
    };
    state = build((value) => settle(() => resolve(value)), (error) => settle(() => reject(error)));
    pendingActionDialogStore.setState(state);
    signal.addEventListener('abort', () => settle(() => resolve(abortedValue)), { once: true });
  });
}

export function openPendingSignReview(request: PendingSignReviewRequest, signal: AbortSignal): Promise<boolean> {
  return show(signal, false, (resolve) => ({ kind: 'review', request, resolve }));
}

export function openPendingDismissConfirm(request: { item: PendingAction; message: string; wallet: ExternallyOwnedAccount }, signal: AbortSignal): Promise<string | null> {
  return show(signal, null, (resolve, reject) => ({ kind: 'dismiss', ...request, resolve, reject }));
}

export function showPendingActionError(title: string, error: unknown) {
  pendingActionDialogStore.setState({ kind: 'error', title, message: error instanceof Error ? error.message : String(error) });
}
export function closePendingActionDialog() { pendingActionDialogStore.setState(null); }
