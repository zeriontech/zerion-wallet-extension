import { nanoid } from 'nanoid';
import type { BlockchainType } from 'src/shared/wallet/classifiers';

export interface LedgerSignParams { ecosystem?: BlockchainType; supportBluetooth?: boolean }
export interface LedgerIframeController {
  getContentWindow: () => Window | null;
  setSignParams: (partial: LedgerSignParams) => void;
  cancelInFlight: () => void;
}

let activeController: LedgerIframeController | null = null;
export function setLedgerIframeController(controller: LedgerIframeController | null): void { activeController = controller; }
export function getLedgerIframeController(): LedgerIframeController | null { return activeController; }
export function postLedgerSignParams(partial: LedgerSignParams) { activeController?.setSignParams(partial); }
export function postLedgerMessage(method: string, params?: unknown) {
  activeController?.getContentWindow()?.postMessage({ id: nanoid(), method, params: params ?? {} }, '*');
}
