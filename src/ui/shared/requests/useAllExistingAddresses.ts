import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { isHardwareContainer, isMnemonicContainer, isSignerContainer } from 'src/shared/types/validators';
import { walletPort } from '../channels';
function useAddresses(predicate: (value: any) => boolean) { const { data } = useQuery({ queryKey: ['wallet/uiGetWalletGroups'], queryFn: () => walletPort.request('uiGetWalletGroups'), staleTime: 30000 }); return useMemo(() => (data as any[] | undefined)?.filter((group) => predicate(group.walletContainer)).flatMap((group) => group.walletContainer.wallets).map((wallet) => normalizeAddress(wallet.address)), [data, predicate]); }
export function useAllExistingMnemonicAddresses() { return useAddresses(isMnemonicContainer); }
export function useAllSignerOrHwAddresses() { return useAddresses((value) => isSignerContainer(value) || isHardwareContainer(value)); }
