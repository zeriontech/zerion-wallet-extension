export const BUILDER_FEE_DENOMINATOR = 100_000;
export const builderFeeUnitToRate = (units: number) => units / BUILDER_FEE_DENOMINATOR;
export const builderFeeUnitToMaxFeeRateString = (units: number) =>
  `${(units / BUILDER_FEE_DENOMINATOR) * 100}%`;
export interface FeeRateInputs {
  userCrossRate: number;
  referralDiscount: number;
  builderFeeUnits: number;
}
export interface FeeBreakdown {
  hyperliquidRate: number;
  zerionRate: number;
  totalRate: number;
}
export function calculateFeeBreakdown({
  userCrossRate,
  referralDiscount,
  builderFeeUnits,
}: FeeRateInputs): FeeBreakdown {
  const hyperliquidRate = userCrossRate * (1 - referralDiscount),
    zerionRate = builderFeeUnitToRate(builderFeeUnits);
  return { hyperliquidRate, zerionRate, totalRate: hyperliquidRate + zerionRate };
}
