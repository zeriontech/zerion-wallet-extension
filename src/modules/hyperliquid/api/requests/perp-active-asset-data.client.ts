import { postInfo } from '../postInfo';
import type {
  PerpActiveAssetData,
  PerpActiveAssetDataPayload,
} from './perp-active-asset-data.types';
export const perpActiveAssetData = (payload: PerpActiveAssetDataPayload) =>
  postInfo<PerpActiveAssetData>({
    type: 'activeAssetData',
    user: payload.address,
    coin: payload.coin,
  });
