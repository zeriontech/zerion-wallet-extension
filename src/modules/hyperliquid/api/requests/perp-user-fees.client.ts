import { postInfo } from '../postInfo';
import type { PerpUserFees, PerpUserFeesPayload } from './perp-user-fees.types';
export const perpUserFees = (payload: PerpUserFeesPayload) =>
  postInfo<PerpUserFees>({ type: 'userFees', user: payload.address });
