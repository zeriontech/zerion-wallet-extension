import { estimateNetworkFee } from './estimateNetworkFee';
export async function getNetworkFeeEstimation(params: Omit<Parameters<typeof estimateNetworkFee>[0], 'getNonce'>): ReturnType<typeof estimateNetworkFee> { return estimateNetworkFee({ ...params, getNonce: async () => 0 }); }
