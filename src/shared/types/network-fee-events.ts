import type { NetworkFeeSpeed } from './TransactionConfiguration';
export type NetworkFeeAnalyticsFlow = 'send' | 'swap' | 'dapp';
export type NetworkFeeAnalyticsLevel = 'fast' | 'slow' | 'custom';
export interface NetworkFeeLevelChangedParams { level: NetworkFeeAnalyticsLevel; chain: string; flow: NetworkFeeAnalyticsFlow }
export const toNetworkFeeAnalyticsLevel = (speed: NetworkFeeSpeed): NetworkFeeAnalyticsLevel => speed === 'average' ? 'slow' : speed;
