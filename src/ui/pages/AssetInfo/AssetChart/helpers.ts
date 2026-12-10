import BigNumber from 'bignumber.js';
import { capitalize } from 'src/shared/capitalize';
import type { Asset } from 'src/modules/zerion-api/requests/asset-get-fungible-full-info';
import { formatPriceValue } from 'src/shared/units/formatPriceValue';
import { formatTokenValue } from 'src/shared/units/formatTokenValue';
import { ellipsis, minus } from 'src/shared/typography';
import type { AssetChartAction } from './types';

type AssetChartPointAction = {
  title: string;
  balance: string;
  value: string;
  direction: AssetChartAction['direction'];
};
const SMALL_QUANTITY_THRESHOLD = 0.0000001;

export function serializeAssetChartActions({
  action,
  asset,
  currency,
}: {
  action: AssetChartAction;
  asset: Asset;
  currency: string;
}) {
  const quantity = new BigNumber(action.quantity);
  const small = quantity.abs().lt(SMALL_QUANTITY_THRESHOLD);
  const symbol = asset.symbol.length > 5 ? `${asset.symbol.slice(0, 5)}${ellipsis}` : asset.symbol;
  const magnitude = small ? SMALL_QUANTITY_THRESHOLD : quantity.abs();
  const data: AssetChartPointAction = {
    title: capitalize(action.type || 'total'),
    balance: `${quantity.isPositive() ? '+' : minus}${small ? '<' : ''}${formatTokenValue(
      magnitude,
      symbol,
      { notation: quantity.abs().gte(100000) ? 'compact' : undefined },
    )}`,
    value: formatPriceValue(Math.abs(action.value), 'en', currency),
    direction: action.direction,
  };
  return JSON.stringify(data);
}

export function deserializeAssetChartActions(data: string) {
  return JSON.parse(data) as AssetChartPointAction;
}
