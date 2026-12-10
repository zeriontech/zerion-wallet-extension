import type { AddEthereumChainParameter } from '../types/AddEthereumChainParameter';
export interface EthereumChainConfig { value: AddEthereumChainParameter; previousIds: string[] | null; id: string; origin: string; created: number; updated: number; [key: string]: unknown }
export interface ChainConfigV1 { version: 1; ethereumChains: Array<{ value: Record<string, any>; [key: string]: unknown }> }
export interface ChainConfigV2 { version: 2; ethereumChainConfigs: EthereumChainConfig[]; visitedChains?: string[]; pinnedChains?: string[] }
export interface ChainConfig extends Omit<ChainConfigV2, 'version'> { version: 3 }
