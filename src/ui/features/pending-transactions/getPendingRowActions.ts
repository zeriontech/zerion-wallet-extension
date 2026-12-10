import type { WalletContainer } from 'src/background/Wallet/model/types';
import type { PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';
import { isReadonlyContainer } from 'src/shared/types/validators';
import { getPendingStatus } from './getPendingStatus';

export type PendingRowActions = {
  rowSign: boolean;
  infoSign: boolean;
  infoDismiss: boolean;
};

const unavailable: PendingRowActions = {
  rowSign: false,
  infoSign: false,
  infoDismiss: false,
};

export function getPendingRowActions(
  row: PendingAction,
  wallet: WalletContainer | null | undefined,
  nowMs: number,
): PendingRowActions {
  if (!wallet || isReadonlyContainer(wallet) || row.status !== 'unsigned') return unavailable;
  const canSign = getPendingStatus(row, nowMs).kind === 'readyToSign';
  return { rowSign: canSign, infoSign: canSign, infoDismiss: true };
}
