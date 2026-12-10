import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import type { AssetVisibilityChangedParams } from 'src/shared/types/asset-events';
import { emitter } from 'src/ui/shared/events';
export function reportAssetSpam(assetId: string, walletAddress?: string) {
  void ZerionAPI.assetReportSpam({
    assetId,
    ...(walletAddress ? { wallet: walletAddress } : {}),
  }).catch(() => undefined);
}
export function trackAssetVisibilityChanged(params: AssetVisibilityChangedParams) {
  emitter.emit('assetVisibilityChanged', params);
}
