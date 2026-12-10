import type { AssetFullInfo } from 'src/modules/zerion-api/requests/asset-get-fungible-full-info';
export const SPAM_LIQUIDITY_LIMIT = 10_000;
export function isLikelySpam(info: AssetFullInfo): boolean {
  return (
    !info.fungible.verified &&
    (info.fungible.new || (info.extra.liquidity ?? 0) < SPAM_LIQUIDITY_LIMIT)
  );
}
export function shouldShowHideTokenHint({
  fullInfo,
  hiddenFungibleIds,
  hiddenListReady,
  hasSeenHint,
  isHidden,
}: {
  fullInfo: AssetFullInfo | undefined;
  hiddenFungibleIds: readonly string[];
  hiddenListReady: boolean;
  hasSeenHint: boolean;
  isHidden: boolean;
}): boolean {
  return Boolean(
    fullInfo &&
    hiddenListReady &&
    !hasSeenHint &&
    !isHidden &&
    !hiddenFungibleIds.length &&
    isLikelySpam(fullInfo),
  );
}
