import type { PerpUserRole } from '../api/requests/perp-user-role.types';
import type { PerpReferral } from '../api/requests/perp-referral.types';
import type { PerpClearinghouseState } from '../api/requests/perp-clearinghouse-state.types';
import { perpUserRole } from '../api/requests/perp-user-role.client';
import { perpReferral } from '../api/requests/perp-referral.client';
import { perpMaxBuilderFee } from '../api/requests/perp-max-builder-fee.client';
import { perpClearinghouseState } from '../api/requests/perp-clearinghouse-state.client';
export interface PreflightLeverage {
  value: number;
  isCross: boolean;
}
export interface PreflightState {
  hyperliquidEnabled: boolean;
  referrerSet: boolean;
  builderFeeApproved: boolean;
  currentLeverage: PreflightLeverage | null;
}
export interface PreflightFetchInput {
  address: string;
  builder: string;
  requiredMaxBuilderFee: number;
  coin?: string;
  dexIdentifier?: string;
}
export interface PreflightRawState {
  userRole: PerpUserRole | null;
  referral: PerpReferral | null;
  maxBuilderFee: number | null;
  clearinghouseState: PerpClearinghouseState | null;
}
export function derivePreflightState(
  raw: PreflightRawState,
  input: Pick<PreflightFetchInput, 'requiredMaxBuilderFee' | 'coin'>,
): PreflightState {
  const position = input.coin
    ? raw.clearinghouseState?.assetPositions.find(
        (x) => x.position.coin.toLowerCase() === input.coin?.toLowerCase(),
      )?.position
    : undefined;
  return {
    hyperliquidEnabled: raw.userRole != null && raw.userRole.role !== 'missing',
    referrerSet: Boolean(raw.referral?.referredBy),
    builderFeeApproved:
      raw.maxBuilderFee != null && raw.maxBuilderFee >= input.requiredMaxBuilderFee,
    currentLeverage: position
      ? { value: position.leverage.value, isCross: position.leverage.type === 'cross' }
      : null,
  };
}
export async function fetchPreflightState(input: PreflightFetchInput): Promise<PreflightState> {
  const [userRole, referral, maxBuilderFee, clearinghouseState] = await Promise.all([
    perpUserRole({ address: input.address }),
    perpReferral({ address: input.address }),
    perpMaxBuilderFee({ address: input.address, builder: input.builder }),
    input.coin
      ? perpClearinghouseState({ address: input.address, dexIdentifier: input.dexIdentifier })
      : null,
  ]);
  return derivePreflightState({ userRole, referral, maxBuilderFee, clearinghouseState }, input);
}
