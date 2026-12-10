import { Store } from 'src/shared/store/store';
import type { ConfidentialDecryptTrigger } from 'src/shared/types/confidential-events';
export interface RevealDialogRequest { address: string; trigger: ConfidentialDecryptTrigger }
export const revealDialogStore = new Store<RevealDialogRequest | null>(null);
export function openRevealDialog(request: RevealDialogRequest) { revealDialogStore.setState(request); }
export function closeRevealDialog() { revealDialogStore.setState(null); }
