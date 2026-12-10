export type NetworkFeePreset = 'fast' | 'average';
export interface SavedCustomNetworkFee { maxFee?: number; priorityFee?: number; gasPrice?: number; savedAt: number }
export interface SavedNetworkFee { preset: NetworkFeePreset; custom?: SavedCustomNetworkFee; customActive?: boolean }
export type NetworkFeePreferences = Record<string, SavedNetworkFee | undefined>;
