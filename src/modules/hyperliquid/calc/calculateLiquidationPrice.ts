export interface LiquidationLeverageInput {
  value: number;
  rawUsd?: number | null;
}
export function calculateIsolatedLiquidationPrice({
  mid,
  floatSide,
  leverage,
  positionSzi,
  userSz,
  totalNtlPos,
  updatedPosition,
  maxLeverage,
}: {
  mid: number;
  floatSide: number;
  leverage: LiquidationLeverageInput;
  positionSzi: number;
  userSz: number;
  totalNtlPos: number;
  updatedPosition: number;
  maxLeverage: number;
}): number | null {
  let trade = floatSide * userSz,
    cash = leverage.rawUsd ?? 0,
    position = positionSzi;
  if (position && trade > 0 !== position > 0) {
    const amount = Math.min(Math.abs(trade), Math.abs(position)),
      signed = trade < 0 ? -amount : amount;
    cash -= ((cash + mid * position) * amount) / Math.abs(position);
    trade -= signed;
    position += signed;
    cash -= mid * signed;
  }
  if (!position || trade > 0 === position > 0) {
    cash += Math.abs(mid * trade) / leverage.value - mid * trade;
    position += trade;
  }
  if (!position) cash = 0;
  const maintenance = maxLeverage * 2,
    correction = 1 - floatSide / maintenance;
  if (!correction || !updatedPosition) return null;
  const equity = updatedPosition * mid + cash,
    side = updatedPosition > 0 ? 1 : -1,
    price =
      mid - (side * (equity - totalNtlPos / maintenance)) / Math.abs(updatedPosition) / correction;
  return price > 0 && price <= 1e15 ? price : null;
}
