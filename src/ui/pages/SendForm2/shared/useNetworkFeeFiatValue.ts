import BigNumber from 'bignumber.js';
import { useAssetListFungibles } from 'src/modules/zerion-api/hooks/useAssetListFungibles';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';

type FeeLike = { amount: { quantity: string } | null; fungible: { id: string } | null } | null | undefined;

export function useNetworkFeeFiatValue({ networkFee, network, currency }: {
  networkFee: FeeLike;
  network: NetworkInfo | null;
  currency: string;
}) {
  const feeFungibleId = networkFee?.fungible?.id ?? network?.baseAsset?.id;
  const query = useAssetListFungibles(feeFungibleId ? { fungibleIds: [feeFungibleId], currency } : { currency }, { suspense: false });
  const feePrice = query.data?.data.find((item) => item.id === feeFungibleId)?.meta.price ?? null;
  const feeQuantity = networkFee?.amount?.quantity ?? null;
  const feeFiatValue = feeQuantity && feePrice != null ? new BigNumber(feeQuantity).times(feePrice).toNumber() : null;
  return { feeFungibleId, feePrice, feeQuantity, feeFiatValue };
}
