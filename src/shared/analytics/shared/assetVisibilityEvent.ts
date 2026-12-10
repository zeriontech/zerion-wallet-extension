import type { AssetVisibilityChangedParams } from '../../types/asset-events';
export function getAssetVisibilityEvent(data: AssetVisibilityChangedParams) {
  return {
    event: data.isHidden ? 'General: Asset Hidden' : 'General: Asset Unhidden',
    properties: { asset_id: data.assetId, asset_name: data.assetName, asset_symbol: data.assetSymbol, entry_point: data.entryPoint, screen_name: data.screenName, hidden_assets_count: data.hiddenAssetsCount },
  };
}
