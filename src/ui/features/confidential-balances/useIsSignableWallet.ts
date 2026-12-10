import { isBareWallet, isDeviceAccount } from 'src/shared/types/validators';
import { useWalletByAddress } from './useConfidentialPermits';
export function useIsSignableWallet(address: string | null | undefined): boolean | null {
  const { data, isFetched } = useWalletByAddress(address);
  return isFetched ? Boolean(data && (isBareWallet(data) || isDeviceAccount(data))) : null;
}
