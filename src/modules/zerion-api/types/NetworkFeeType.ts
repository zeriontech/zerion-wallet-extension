import type { Fungible } from './Fungible';
export interface NetworkFeeType { free: boolean; gasUsed?: number | null; amount: { quantity: string; value: number | null; usdValue: number | null } | null; fungible: Fungible | null }
