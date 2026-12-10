import { postInfo } from '../postInfo';
import type { PerpFill, PerpUserFillsPayload } from './perp-user-fills.types';
export const perpUserFills = (payload: PerpUserFillsPayload) =>
  postInfo<PerpFill[]>({ type: 'userFills', user: payload.address, aggregateByTime: true });
