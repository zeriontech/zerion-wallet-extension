import type { TypedData } from '../../ethereum/message-signing/TypedData';
import type {
  ExchangeAction,
  ExchangePlaceOrderAction,
  ExchangeRequestBody,
} from '../actions/types';
import type { ExchangeResponse } from '../api/submitExchangeAction.types';
import { buildSetAbstractionAction } from '../actions/buildSetAbstractionAction';
import { buildSetReferrerAction } from '../actions/buildSetReferrerAction';
import { buildApproveBuilderFeeAction } from '../actions/buildApproveBuilderFeeAction';
import { buildUpdateLeverageAction } from '../actions/buildUpdateLeverageAction';
import { buildWithdraw3Action } from '../actions/buildWithdraw3Action';
import { builderFeeUnitToMaxFeeRateString } from '../fees/calculateFeeRate';
import { getOrderLegError, isOrderResponseBody } from '../api/submitExchangeAction.types';
import type * as Activity from '../perpsActivityStore';
import type { PreflightFetchInput, PreflightState } from './preflightState';
import { fetchPreflightState } from './preflightState';
import { HyperliquidExchangeError, signAndSubmit } from './signAndSubmit';
type TradeIntent = {
  kind: 'open' | 'add' | 'close';
  coin: string;
  dexIdentifier?: string;
  asset: number;
  isCross: boolean;
  desiredLeverage: number;
  order: ExchangePlaceOrderAction;
  successText: string;
};
type LeverageIntent = {
  kind: 'updateLeverage';
  coin: string;
  dexIdentifier?: string;
  asset: number;
  isCross: boolean;
  desiredLeverage: number;
  successText: string;
};
type WithdrawIntent = {
  kind: 'withdraw';
  amount: string;
  destination: string;
  successText: string;
};
export type PerpsIntent = TradeIntent | LeverageIntent | WithdrawIntent;
export interface RunIntentContext {
  address: string;
  builder: string;
  requiredMaxBuilderFee: number;
  referralCode: string;
}
type StoreApi = Pick<typeof Activity, 'start' | 'advance' | 'succeed' | 'fail'>;
export interface RunIntentDeps {
  signTypedData: (data: TypedData) => Promise<string>;
  submit?: (body: ExchangeRequestBody) => Promise<ExchangeResponse>;
  fetchPreflightState?: (input: PreflightFetchInput) => Promise<PreflightState>;
  store?: StoreApi;
  now?: () => number;
}
type Step = { label: string; action: (nonce: number) => ExchangeAction };
function steps(intent: PerpsIntent, context: RunIntentContext, state: PreflightState): Step[] {
  const result: Step[] = [];
  if (!state.hyperliquidEnabled)
    result.push({
      label: 'Enabling Hyperliquid…',
      action: (nonce) => buildSetAbstractionAction({ user: context.address, nonce }),
    });
  if (intent.kind !== 'withdraw' && intent.kind !== 'updateLeverage') {
    if (!state.referrerSet)
      result.push({
        label: 'Setting referrer…',
        action: () => buildSetReferrerAction({ code: context.referralCode }),
      });
    if (!state.builderFeeApproved)
      result.push({
        label: 'Approving builder fee…',
        action: (nonce) =>
          buildApproveBuilderFeeAction({
            builder: context.builder,
            nonce,
            maxFeeRate: builderFeeUnitToMaxFeeRateString(context.requiredMaxBuilderFee),
          }),
      });
  }
  if (
    intent.kind === 'open' &&
    (!state.currentLeverage ||
      state.currentLeverage.value !== intent.desiredLeverage ||
      state.currentLeverage.isCross !== intent.isCross)
  )
    result.push({
      label: 'Setting leverage…',
      action: () =>
        buildUpdateLeverageAction({
          asset: intent.asset,
          isCross: intent.isCross,
          leverage: intent.desiredLeverage,
        }),
    });
  const main: Step =
    intent.kind === 'withdraw'
      ? {
          label: 'Submitting withdrawal…',
          action: (nonce) =>
            buildWithdraw3Action({
              amount: intent.amount,
              destination: intent.destination,
              time: nonce,
            }),
        }
      : intent.kind === 'updateLeverage'
        ? {
            label: 'Updating leverage…',
            action: () =>
              buildUpdateLeverageAction({
                asset: intent.asset,
                isCross: intent.isCross,
                leverage: intent.desiredLeverage,
              }),
          }
        : {
            label: intent.kind === 'close' ? 'Closing position…' : 'Placing order…',
            action: () => intent.order,
          };
  return [...result, main];
}
export async function runIntent({
  intent,
  context,
  deps,
}: {
  intent: PerpsIntent;
  context: RunIntentContext;
  deps: RunIntentDeps;
}): Promise<void> {
  const store = deps.store ?? (await import('../perpsActivityStore')),
    fetchState = deps.fetchPreflightState ?? fetchPreflightState,
    input: PreflightFetchInput = {
      address: context.address,
      builder: context.builder,
      requiredMaxBuilderFee: context.requiredMaxBuilderFee,
      coin: intent.kind === 'withdraw' ? undefined : intent.coin,
      dexIdentifier: intent.kind === 'withdraw' ? undefined : intent.dexIdentifier,
    },
    kinds = {
      open: 'perps-open',
      add: 'perps-add',
      close: 'perps-close',
      updateLeverage: 'perps-open',
      withdraw: 'perps-withdraw',
    } as const;
  store.start({
    kind: kinds[intent.kind],
    label:
      intent.kind === 'withdraw'
        ? 'Preparing withdrawal…'
        : intent.kind === 'updateLeverage'
          ? 'Updating leverage…'
          : 'Preparing order…',
    coin: intent.kind === 'withdraw' ? null : intent.coin,
  });
  try {
    let plan = steps(intent, context, await fetchState(input)),
      retry = true,
      warning: string | null = null,
      index = 0;
    while (index < plan.length) {
      const step = plan[index],
        main = index === plan.length - 1;
      store.advance({ label: step.label });
      try {
        const nonce = (deps.now ?? Date.now)(),
          action = step.action(nonce),
          response = await signAndSubmit({ action, nonce }, deps);
        if (main && response.status === 'ok' && isOrderResponseBody(response.response)) {
          const errors = response.response.data.statuses.map(getOrderLegError);
          if (errors[0]) throw new HyperliquidExchangeError(errors[0]);
          warning = errors.slice(1).filter(Boolean).join('; ') || null;
        }
        index++;
      } catch (error) {
        if (main && retry) {
          retry = false;
          plan = steps(intent, context, await fetchState(input));
          index = 0;
          continue;
        }
        throw error;
      }
    }
    store.succeed({
      text: warning ? `${intent.successText}, TP/SL failed: ${warning}` : intent.successText,
    });
  } catch (error) {
    const reason = error instanceof Error ? error : new Error(String(error));
    store.fail(reason);
    throw error;
  }
}
