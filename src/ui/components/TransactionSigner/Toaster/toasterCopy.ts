import { truncateAddress } from 'src/ui/shared/truncateAddress';
import type { ToasterView } from '../types';
import type { TerminalKind } from './useToasterSession';

export const HISTORY_PATH = '/overview/history';
const progress = { approve: 'Approving', swap: 'Swapping', bridge: 'Bridging', send: 'Sending' };
const success = { approve: 'Approved', swap: 'Swapped', bridge: 'Bridged', send: 'Sent' };
const failed = { approve: 'Approve failed', swap: 'Swap failed', bridge: 'Bridge failed', send: 'Send failed' };
export function getTitle(view: ToasterView | undefined, terminal: TerminalKind | null): string {
  if (!terminal) return view ? progress[view.kind] : 'Executing';
  if (terminal === 'failed') return view ? failed[view.kind] : 'Failed';
  if (terminal === 'submitted') return 'Transaction submitted';
  if (terminal === 'complete') return 'Complete your transaction';
  if (terminal === 'success') {
    if (!view) return 'Done';
    return view.kind === 'bridge' ? 'Cross-chain swaps' : success[view.kind];
  }
  return terminal;
}
export type Subtitle =
  | { type: 'text'; text: string }
  | { type: 'directional'; from: string; to: string };
function standardSubtitle(view: ToasterView): Subtitle {
  if (view.kind === 'approve') return { type: 'text', text: view.token.symbol };
  if (view.kind === 'send')
    return {
      type: 'directional',
      from: view.token.symbol,
      to: view.recipient.name ?? truncateAddress(view.recipient.address, 4),
    };
  return { type: 'directional', from: view.sent.symbol, to: view.received.symbol };
}
export function getSubtitle(
  view: ToasterView | undefined,
  terminal: TerminalKind | null,
): Subtitle | null {
  if (terminal === 'submitted') return { type: 'text', text: 'Follow its progress in History.' };
  if (terminal === 'complete')
    return {
      type: 'text',
      text: 'One more transaction needs your signature. Continue in History.',
    };
  if (terminal === 'success' && view?.kind === 'bridge')
    return { type: 'text', text: 'may take a few minutes' };
  if (terminal === 'success' || terminal === 'failed' || terminal === null)
    return view ? standardSubtitle(view) : null;
  return terminal;
}
export interface TerminalAction { label: string; to: string }
export function getTerminalAction(terminal: TerminalKind | null): TerminalAction | null {
  if (terminal === 'submitted' || terminal === 'complete')
    return { label: 'Go to History', to: HISTORY_PATH };
  if (terminal === 'success' || terminal === 'failed' || terminal === null) return null;
  return terminal;
}
