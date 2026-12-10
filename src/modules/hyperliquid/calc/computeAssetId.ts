import { BUILDER_DEX_ASSET_ID_BASE, BUILDER_DEX_ASSET_ID_DEX_STRIDE } from '../constants';
export const computeAssetId = ({ index, dexIndex }: { index: number; dexIndex?: number }) =>
  dexIndex == null
    ? index
    : BUILDER_DEX_ASSET_ID_BASE + dexIndex * BUILDER_DEX_ASSET_ID_DEX_STRIDE + index;
