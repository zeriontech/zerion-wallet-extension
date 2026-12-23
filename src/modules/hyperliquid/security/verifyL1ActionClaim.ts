import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import type { ExchangeSetReferrerAction } from '../actions/types';
import { hashAction } from '../signature/hashAction';
import {
  getHyperliquidSignatureSummary,
  type HyperliquidSignatureSummary,
} from './hyperliquidTypedData';

/** What our own code says is behind the hash of an L1 action */
export interface L1ActionClaim {
  action: ExchangeSetReferrerAction;
  nonce: number;
}

function parseClaim(claimRaw: string): L1ActionClaim | null {
  try {
    const claim = JSON.parse(claimRaw) as Partial<L1ActionClaim> | null;
    return claim?.action?.type === 'setReferrer' &&
      typeof claim.action.code === 'string' &&
      typeof claim.nonce === 'number'
      ? { action: { type: 'setReferrer', code: claim.action.code }, nonce: claim.nonce }
      : null;
  } catch {
    return null;
  }
}

/**
 * Hyperliquid signs L1 actions as an opaque hash, so the payload alone can't
 * tell the user what it does. A claim is believed only when it hashes to the
 * exact `connectionId` being signed; anything else keeps the generic summary.
 */
export async function getVerifiedSignatureSummary(
  typedData: TypedData,
  claimRaw: string | null,
): Promise<HyperliquidSignatureSummary | null> {
  const summary = getHyperliquidSignatureSummary(typedData);
  const claim = claimRaw ? parseClaim(claimRaw) : null;
  if (!summary?.isL1Action || !claim) return summary;
  const connectionId = await hashAction(claim);
  return connectionId === typedData.message.connectionId
    ? { ...summary, kind: 'setReferrer', code: claim.action.code }
    : summary;
}
