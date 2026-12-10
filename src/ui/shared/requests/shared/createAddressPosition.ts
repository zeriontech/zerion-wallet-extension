import { capitalize } from 'src/shared/capitalize';
import type { AddressPosition } from 'src/defi-sdk.types';
import { getBaseAssetImplementation, type NetworkInfo } from 'src/modules/networks/NetworkInfo';
export function createAddressPosition({ balance, network }: { balance: string; network: NetworkInfo }): AddressPosition {
  const asset = network.baseAsset; const implementation = getBaseAssetImplementation(network); const fallback = asset?.symbol?.toLowerCase(); const decimals = Number(implementation?.decimals) || NaN;
  return { chain: network.id, value: null, apy: null, id: `${asset?.symbol}-${network.id}-asset`, included_in_chart: false, name: 'Asset', quantity: balance, protocol: null, dapp: null, type: 'asset', is_displayable: true, asset: { is_displayable: true, type: null, name: asset?.name || `${capitalize(network.name)} Token`, symbol: asset?.symbol || '<unknown-symbol>', id: asset?.id || fallback || '<unknown-id>', asset_code: implementation?.address || fallback || '<unknown-id>', decimals, icon_url: asset?.iconUrl || network.iconUrl || null, is_verified: false, price: null, implementations: { [network.id]: { address: implementation?.address ?? null, decimals } } }, parent_id: null };
}
