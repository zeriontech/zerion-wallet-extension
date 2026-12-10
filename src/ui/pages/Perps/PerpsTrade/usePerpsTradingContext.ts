import { useMemo } from 'react';
import { calculateFeeBreakdown } from 'src/modules/hyperliquid/fees/calculateFeeRate';

export interface PerpsTradingContext {
  isReady: boolean;
  builderAddress: string;
  builderFeeUnits: number;
  maxApproveBuilderFeeUnits: number;
  premiumApplied: boolean;
  referralCode: string;
  hyperliquidRate: number;
  zerionRate: number;
  totalRate: number;
}

export function usePerpsTradingContext(_props: { address: string }): PerpsTradingContext {
  return useMemo(
    () => ({
      isReady: false,
      builderAddress: '',
      builderFeeUnits: 0,
      maxApproveBuilderFeeUnits: 0,
      premiumApplied: false,
      referralCode: '',
      ...calculateFeeBreakdown({ userCrossRate: 0, referralDiscount: 0, builderFeeUnits: 0 }),
    }),
    [],
  );
}
