import { isCustomNetworkId } from 'src/modules/ethereum/chains/helpers';
import { NetworkId } from 'src/modules/networks/NetworkId';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { Networks } from 'src/modules/networks/Networks';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
import type { NetworkSelectDistribution } from './types';

export type NetworkGroup = { key: 'pinned' | 'main' | 'other'; name: string | null; items: NetworkInfo[] };
export type NetworkGroups = NetworkGroup[];

function compare(a: NetworkInfo, b: NetworkInfo, distribution: NetworkSelectDistribution | null) {
  const aValue = distribution?.positionsChainsDistribution[String(a.id)];
  const bValue = distribution?.positionsChainsDistribution[String(b.id)];
  if (aValue && bValue) return bValue - aValue;
  if (aValue) return -1;
  if (bValue) return 1;
  const aName = a.name.toLowerCase();
  const bName = b.name.toLowerCase();
  return aName < bName ? -1 : aName > bName ? 1 : 0;
}

export function createGroups2({
  networks,
  standard,
  chainDistribution,
  testnetMode,
  filterPredicate = () => true,
}: {
  standard: BlockchainType | 'all';
  networks: Networks;
  chainDistribution: NetworkSelectDistribution | null;
  testnetMode: boolean;
  filterPredicate?: (network: NetworkInfo) => boolean;
}): NetworkGroups {
  const eligible = (network: NetworkInfo) =>
    Boolean(network.testnet) === testnetMode && !network.hidden && filterPredicate(network);
  const pinned = networks.getPinnedNetworks(standard).filter(eligible);
  const pinnedIds = new Set(pinned.map(({ id }) => id));
  const available = networks.getDefaultNetworks(standard).filter(eligible).filter(({ id }) => !pinnedIds.has(id));
  const preferred = standard === 'solana' ? NetworkId.Solana : null;
  const isOther = (network: NetworkInfo) =>
    network.id !== preferred && (!chainDistribution?.chains[network.id] || isCustomNetworkId(network.id));
  const main = available.filter((network) => !isOther(network)).sort((a, b) => {
    if (a.id === preferred) return -1;
    if (b.id === preferred) return 1;
    return compare(a, b, chainDistribution);
  });
  return [
    { key: 'pinned', name: null, items: pinned },
    { key: 'main', name: null, items: main },
    { key: 'other', name: 'Other Networks', items: available.filter(isOther).sort((a, b) => compare(a, b, null)) },
  ];
}
