import { useCallback, useMemo } from 'react';
import { NetworkId } from 'src/modules/networks/NetworkId';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import { getAddressType } from 'src/shared/wallet/classifiers';
import { CLEARED_NETWORK_FEE_OVERRIDES } from 'src/ui/shared/forms/networkFeeConfiguration';
import { usePinDefaultInput } from 'src/ui/shared/forms/usePinDefaultInput';
import { useSearchParamsObj } from 'src/ui/shared/forms/useSearchParamsObj';
import type { HandleChangeFunction, SendFormState2 } from './types';

export function useFormState({ address, positions }: { address: string; positions: FungiblePosition[] }) {
  const [stored, setStored] = useSearchParamsObj<SendFormState2>();
  const fallback = useMemo<SendFormState2>(() => {
    const largest = [...positions].filter((item) => item.amount.value).sort((a, b) => (b.amount.value ?? 0) - (a.amount.value ?? 0))[0];
    if (largest) return { inputChain: largest.chain.id, inputFungibleId: largest.fungible.id };
    return getAddressType(address) === 'evm'
      ? { inputChain: NetworkId.Ethereum, inputFungibleId: 'eth' }
      : { inputChain: NetworkId.Solana, inputFungibleId: '11111111111111111111111111111111' };
  }, [address, positions]);
  const state = useMemo(() => ({ ...fallback, ...stored }), [fallback, stored]);
  usePinDefaultInput({ userFormState: stored, defaultFormState: fallback, setUserFormState: setStored });
  const change = useCallback<HandleChangeFunction>((key, value) => setStored((old) => ({ ...old, [key]: value })), [setStored]);
  const selectFungible = useCallback((chain: string, fungible: string) => setStored((old) => ({ ...old, ...CLEARED_NETWORK_FEE_OVERRIDES, inputChain: chain, inputFungibleId: fungible, nftId: undefined, nftAmount: undefined })), [setStored]);
  const selectNft = useCallback((nftId: string, chain: string) => setStored((old) => ({ ...old, ...CLEARED_NETWORK_FEE_OVERRIDES, inputChain: chain, inputFungibleId: undefined, inputAmount: undefined, inputKind: undefined, nftId, data: undefined })), [setStored]);
  return [state, change, setStored, selectFungible, selectNft] as const;
}
