import { useQuery } from '@tanstack/react-query';
import { lookupAddressName } from 'src/modules/name-service';
import type { BareWallet } from 'src/shared/types/BareWallet';
import { getWalletDisplayName } from './getWalletDisplayName';
import { persistentQuery } from './requests/queryClientPersistence';
export enum WalletNameType { address, domain, customName }
export const lookupAddressNameKey = 'name-service/lookupAddressName';
export function useProfileName(wallet: Pick<BareWallet, 'address' | 'name'>, options: { padding?: number; maxCharacters?: number } = {}) { const query = useQuery({ queryKey: persistentQuery([lookupAddressNameKey, wallet.address]), queryFn: () => lookupAddressName(wallet.address), enabled: !wallet.name, retry: 0 }); if (wallet.name) return { type: WalletNameType.customName, value: getWalletDisplayName(wallet, options) }; return query.data ? { type: WalletNameType.domain, value: query.data } : { type: WalletNameType.address, value: getWalletDisplayName(wallet, options) }; }
