import type { ChartPoint, ParsedChartPoint } from 'src/ui/components/chart/types';

export type AssetChartActionDirection = 'in' | 'out' | null;
export interface AssetChartAction {
  type?: string | null;
  quantity: string;
  value: number;
  direction: AssetChartActionDirection;
}
export interface AssetChartActions {
  total: AssetChartAction;
  preview?: AssetChartAction[];
  count?: number;
}
export type ParsedAssetChartPoint = ParsedChartPoint<AssetChartActions | null>;
export type AssetChartPoint = ChartPoint<AssetChartActions | null>;
