import { useMemo } from 'react';
import { useCurrency } from 'src/modules/currency/useCurrency';
import { createChain } from 'src/modules/networks/Chain';
import type { Networks } from 'src/modules/networks/Networks';
import { useAssetListFungibles } from 'src/modules/zerion-api/hooks/useAssetListFungibles';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import { useAddressPositionsFromNode2 } from 'src/ui/shared/requests/useAddressPositionsFromNode2';
import type { SendFormState2 } from './types';

export function useInputPosition({ address, formState, positions, networks }: {
  address: string;
  formState: SendFormState2;
  positions: FungiblePosition[];
  networks: Networks;
}): { position: FungiblePosition | null; isLoading: boolean } {
  const { currency } = useCurrency();
  const { inputChain, inputFungibleId } = formState;
  const network = useMemo(() => networks.getByNetworkId(createChain(inputChain)) ?? null, [inputChain, networks]);
  const supportsPositions = network?.flags.supportsPositions ?? true;
  const regular = useMemo(() => positions.find((item) => item.chain.id === inputChain && item.fungible.id === inputFungibleId) ?? null, [inputChain, inputFungibleId, positions]);
  const nodeQuery = useAddressPositionsFromNode2({ address, chain: createChain(inputChain), currency, enabled: Boolean(inputChain) && !supportsPositions && !regular });
  const fromNode = regular ? null : nodeQuery.data?.find((item) => item.fungible.id === inputFungibleId) ?? null;
  const needsSynthetic = Boolean(inputFungibleId && !regular && !fromNode && (supportsPositions || !nodeQuery.isLoading));
  const assetQuery = useAssetListFungibles(inputFungibleId ? { fungibleIds: [inputFungibleId], currency } : { currency });
  const synthetic = useMemo<FungiblePosition | null>(() => {
    const fungible = assetQuery.data?.data[0];
    if (!needsSynthetic || !network || !fungible) return null;
    return { id: `${inputChain}-${inputFungibleId}-empty`, amount: { currency, quantity: '0', value: null, usdValue: null }, fungible, chain: { id: inputChain, name: network.name, iconUrl: network.iconUrl ?? '' } };
  }, [assetQuery.data, currency, inputChain, inputFungibleId, needsSynthetic, network]);
  return {
    position: regular ?? fromNode ?? synthetic,
    isLoading: (!supportsPositions && nodeQuery.isLoading) || (needsSynthetic && assetQuery.isLoading),
  };
}
