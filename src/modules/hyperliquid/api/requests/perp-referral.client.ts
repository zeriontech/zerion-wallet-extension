import { postInfo } from '../postInfo';
import type { PerpReferral, PerpReferralPayload } from './perp-referral.types';
export const perpReferral = (payload: PerpReferralPayload) =>
  postInfo<PerpReferral>({ type: 'referral', user: payload.address });
