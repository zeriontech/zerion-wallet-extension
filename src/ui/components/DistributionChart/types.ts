import type React from 'react';

export type DistributionView = 'grid' | 'lines';
export interface DistributionItem {
  id: string;
  label: string;
  value: number;
  iconUrl?: string | null;
  iconNode?: React.ReactNode;
  accent?: [number, number, number];
  isOthers?: boolean;
}
export interface DistributionTile {
  item: DistributionItem;
  x: number;
  y: number;
  w: number;
  h: number;
}
