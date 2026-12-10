import { postInfo } from '../postInfo';
import type {
  PerpMaxBuilderFeePayload,
  PerpMaxBuilderFeeResponse,
} from './perp-max-builder-fee.types';
export const perpMaxBuilderFee = (payload: PerpMaxBuilderFeePayload) =>
  postInfo<PerpMaxBuilderFeeResponse>({
    type: 'maxBuilderFee',
    user: payload.address,
    builder: payload.builder,
  });
