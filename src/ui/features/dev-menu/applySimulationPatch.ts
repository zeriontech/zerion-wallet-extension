import BigNumber from 'bignumber.js';
import type { Warning } from 'src/modules/zerion-api/requests/wallet-simulate-transaction';
import type {
  AddressAction,
  Amount,
  Transfer,
} from 'src/modules/zerion-api/requests/wallet-get-actions';
import type { DevMenuState } from './store-types';

type Patchable = {
  data: { action: AddressAction | null; warnings: Warning[] };
  errors?: { title: string; detail: string }[];
};

function reduceIncoming(transfer: Transfer): Transfer {
  if (transfer.direction !== 'in' || transfer.nft || !transfer.amount) return transfer;
  const amount: Amount = transfer.amount;
  return {
    ...transfer,
    amount: {
      ...amount,
      quantity: new BigNumber(amount.quantity)
        .times(0.5)
        .integerValue(BigNumber.ROUND_DOWN)
        .toFixed(0),
      value: amount.value == null ? amount.value : amount.value / 2,
      usdValue: amount.usdValue == null ? amount.usdValue : amount.usdValue / 2,
    },
  };
}

export function applySimulationPatch<T extends Patchable | null | undefined>(
  result: T,
  state: DevMenuState,
): T {
  if (!result) return result;
  const warning = state.simulationWarningOverride;
  const status = state.simulationStatusOverride;
  const discrepancy = state.simulationOutputDiscrepancy;
  if (warning === 'off' && status === 'off' && discrepancy === 'off') return result;

  let action = result.data.action;
  if (action && status !== 'off') {
    action = {
      ...action,
      status: 'failed',
      acts: action.acts?.map((act) => ({ ...act, status: 'failed' })) ?? action.acts,
    };
  }
  if (action?.content?.transfers && discrepancy !== 'off') {
    action = {
      ...action,
      content: {
        ...action.content,
        transfers: action.content.transfers.map(reduceIncoming),
      },
    };
  }
  const warnings = warning === 'off'
    ? result.data.warnings
    : result.data.warnings.concat({
        severity: warning,
        title: `[Dev] Injected ${warning} warning`,
        description: 'Forced by Dev Menu',
        details: '',
      });
  return { ...result, data: { ...result.data, action, warnings } } as T;
}
