import { useMemo } from 'react';
import type { NetworkFeeConfiguration } from 'src/shared/types/TransactionConfiguration';
import { resolveSavedNetworkFee, withSavedNetworkFee } from 'src/shared/networkFeePreference';
import { useGlobalPreferences } from 'src/ui/features/preferences/usePreferences';
import { useEvent } from './useEvent';
export function useNetworkFeePreference(chainId: string | null | undefined) { const { globalPreferences, setGlobalPreferences } = useGlobalPreferences(); const preferences = globalPreferences?.networkFeeByChain; const savedNetworkFee = useMemo(() => chainId ? resolveSavedNetworkFee(preferences, chainId) : null, [preferences, chainId]); const saveNetworkFee = useEvent((configuration: NetworkFeeConfiguration) => { if (chainId) setGlobalPreferences({ networkFeeByChain: withSavedNetworkFee(preferences, chainId, configuration) }); }); return { savedNetworkFee, saveNetworkFee }; }
