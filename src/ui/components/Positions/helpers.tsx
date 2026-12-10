import BigNumber from 'bignumber.js';
import type { AddressPosition } from 'src/defi-sdk.types';
import { getDecimals } from 'src/modules/networks/asset';
import { createChain } from 'src/modules/networks/Chain';
import { baseToCommon } from 'src/shared/units/convert';
import type { AppPortfolio, GroupedFungiblePosition, PositionType } from './types';
import { DEFAULT_APP_ID, DEFAULT_APP_NAME, DEFAULT_NAME } from './types';
import { getPositionChange24h, getPositionValue } from './change24h';

export { getPositionChange24h, getPositionValue };
export type { PositionChange24h } from './change24h';

export const positionTypeToStringMap: Record<PositionType, string> = {
  asset: '',
  deposit: 'Deposited',
  loan: 'Debt',
  reward: 'Reward',
  staked: 'Staking',
  locked: 'Locked',
  investment: 'Investment',
};

export const getPositionBalance = (position: Pick<GroupedFungiblePosition, 'convertedQuantity'>) =>
  new BigNumber(position.convertedQuantity || 0);

export function getFullPositionsValue(
  positions?: Pick<GroupedFungiblePosition, 'value' | 'type'>[] | null,
) {
  return (
    positions?.reduce(
      (total, position) => total + getPositionValue(position) * (position.type === 'loan' ? -1 : 1),
      0,
    ) ?? 0
  );
}

export function getGrossPositionsValue(
  positions?: Pick<GroupedFungiblePosition, 'value'>[] | null,
) {
  return (
    positions?.reduce((total, position) => total + Math.abs(getPositionValue(position)), 0) ?? 0
  );
}

export function sortPositionsByValue<T extends Pick<GroupedFungiblePosition, 'value'>>(
  positions?: T[] | null,
): T[] {
  return positions ? [...positions].sort((a, b) => getPositionValue(b) - getPositionValue(a)) : [];
}

export const isDisplayablePosition = (position: GroupedFungiblePosition) =>
  position.type !== 'asset' || position.isDisplayable !== false;

export const getAppPositions = (app: AppPortfolio) =>
  app.groups.flatMap(({ fungiblePositions }) => fungiblePositions);

export const flattenApps = (apps?: AppPortfolio[] | null) => apps?.flatMap(getAppPositions) ?? [];

export function filterDisplayableApps(apps: AppPortfolio[]): AppPortfolio[] {
  return apps
    .map((app) => {
      if (app.app.id !== DEFAULT_APP_ID) return app;
      const groups = app.groups.map((group) => ({
        ...group,
        fungiblePositions: group.fungiblePositions.filter(isDisplayablePosition),
      }));
      return {
        ...app,
        groups,
        value: getFullPositionsValue(groups.flatMap((group) => group.fungiblePositions)),
      };
    })
    .filter((app) => app.groups.some((group) => group.fungiblePositions.length));
}

export function addressPositionToGroupedPosition(
  position: AddressPosition,
  chain: { id: string; name: string; iconUrl: string | null },
): GroupedFungiblePosition {
  const { asset } = position;
  const decimals = getDecimals({ asset, chain: createChain(position.chain) });
  return {
    id: position.id,
    asset: {
      id: asset.id,
      name: asset.name,
      symbol: asset.symbol,
      implementations: asset.implementations ?? {},
      iconUrl: asset.icon_url,
      price: asset.price && {
        value: asset.price.value,
        relativeChange24h: asset.price.relative_change_24h,
        changedAt: asset.price.changed_at,
      },
      isDisplayable: asset.is_displayable,
      isVerified: asset.is_verified,
      isNew: false,
    },
    convertedQuantity: baseToCommon(position.quantity || 0, decimals).toNumber(),
    type: position.type,
    chains: [{ id: chain.id, name: chain.name, iconUrl: chain.iconUrl ?? '' }],
    value: Number(position.value) || 0,
    isDisplayable: position.is_displayable,
    encrypted: position.encrypted,
  };
}

export function addressPositionsToApps(
  positions: AddressPosition[],
  chain: { id: string; name: string; iconUrl: string | null },
): AppPortfolio[] {
  const fungiblePositions = positions.map((position) =>
    addressPositionToGroupedPosition(position, chain),
  );
  return [
    {
      app: { id: DEFAULT_APP_ID, name: DEFAULT_APP_NAME, iconUrl: null, url: null },
      percentageAllocation: 100,
      value: getFullPositionsValue(fungiblePositions),
      groups: [{ name: DEFAULT_NAME, fungiblePositions }],
    },
  ];
}
