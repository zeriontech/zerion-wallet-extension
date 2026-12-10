import { isCustomNetworkId } from 'src/modules/ethereum/chains/helpers';
import { NetworkId } from 'src/modules/networks/NetworkId';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { Networks } from 'src/modules/networks/Networks';
import type { BlockchainType } from 'src/shared/wallet/classifiers';

type Distribution = { positionsChainsDistribution: Record<string, number>; chains: Record<string, unknown> };
type ListGroup<T> = { key: string; name: string | null; items: T[] };
export type NetworkGroups = ListGroup<NetworkInfo>[];

function compare(a: NetworkInfo, b: NetworkInfo, distribution: Distribution | null) {
  const aValue = distribution?.positionsChainsDistribution[String(a.id)];
  const bValue = distribution?.positionsChainsDistribution[String(b.id)];
  if (aValue && bValue) return bValue - aValue;
  if (aValue) return -1;
  if (bValue) return 1;
  const aName = String(a.name).toLowerCase();
  const bName = String(b.name).toLowerCase();
  return aName < bName ? -1 : aName > bName ? 1 : 0;
}

export function createGroups({
  networks,
  standard,
  chainDistribution,
  testnetMode,
  filterPredicate = () => true,
  sortMainNetworksType = 'by_distribution',
}: {
  standard: BlockchainType | 'all';
  networks: Networks;
  chainDistribution: Distribution | null;
  testnetMode: boolean;
  filterPredicate?: (network: NetworkInfo) => boolean;
  sortMainNetworksType?: 'alphabetical' | 'by_distribution';
}): NetworkGroups {
  const eligible = (network: NetworkInfo) => Boolean(network.testnet) === testnetMode && filterPredicate(network);
  const pinned = networks.getPinnedNetworks(standard).filter(eligible);
  const ids = new Set(pinned.map(({ id }) => id));
  const available = networks.getDefaultNetworks(standard).filter(eligible).filter(({ id }) => !ids.has(id));
  const preferred = standard === 'solana' ? NetworkId.Solana : null;
  const other = (network: NetworkInfo) =>
    network.id !== preferred && (!chainDistribution?.chains[network.id] || isCustomNetworkId(network.id));
  const main = available.filter((network) => !other(network)).sort((a, b) => compare(a, b, sortMainNetworksType === 'by_distribution' ? chainDistribution : null));
  const preferredIndex = main.findIndex(({ id }) => id === preferred);
  if (preferredIndex > 0) main.unshift(...main.splice(preferredIndex, 1));
  return [
    { key: 'pinned', name: null, items: pinned },
    { key: 'main', name: null, items: main },
    { key: 'other', name: 'Other Networks', items: available.filter(other).sort((a, b) => compare(a, b, null)) },
  ];
}
