import type { ExchangeUpdateLeverageAction } from './types';
export const buildUpdateLeverageAction = ({
  asset,
  isCross,
  leverage,
}: {
  asset: number;
  isCross: boolean;
  leverage: number;
}): ExchangeUpdateLeverageAction => ({ type: 'updateLeverage', asset, isCross, leverage });
