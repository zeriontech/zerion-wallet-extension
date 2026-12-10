export interface PerpReferral {
  referredBy: { referrer: string; code: string } | null;
  cumVlm?: string;
  unclaimedRewards?: string;
  claimedRewards?: string;
  builderRewards?: string;
  rewardHistory?: unknown[];
  referrerState?: unknown;
}
export interface PerpReferralPayload {
  address: string;
}
