import { useQuery } from '@tanstack/react-query';
import { walletPort } from '../channels';
export function useWalletGroup({ groupId }: { groupId: string }) { return useQuery({ queryKey: ['wallet/uiGetWalletGroup', groupId], queryFn: () => walletPort.request('uiGetWalletGroup', { groupId }) }); }
export function useWalletGroups(options: { enabled?: boolean } = {}) { return useQuery({ queryKey: ['wallet/uiGetWalletGroups'], queryFn: () => walletPort.request('uiGetWalletGroups'), enabled: options.enabled }); }
