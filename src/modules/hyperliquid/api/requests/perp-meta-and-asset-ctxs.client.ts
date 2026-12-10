import { postInfo } from '../postInfo';
import type {
  PerpMetaAndAssetCtxsPayload,
  PerpMetaAndAssetCtxsResponse,
} from './perp-meta-and-asset-ctxs.types';
export const perpMetaAndAssetCtxs = (payload: PerpMetaAndAssetCtxsPayload = {}) =>
  postInfo<PerpMetaAndAssetCtxsResponse>({
    type: 'metaAndAssetCtxs',
    ...(payload.dexIdentifier ? { dex: payload.dexIdentifier } : {}),
  });
