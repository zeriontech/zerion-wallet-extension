import { useMemo } from 'react';
import { createChain } from 'src/modules/networks/Chain';
import type { Networks } from 'src/modules/networks/Networks';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';

export interface TopNetworksEntry { chainId: string; name: string; iconUrl: string }
export interface TopNetworksOptions {
  limit?: number;
  pinnedFirstChainId?: string | null;
  pinnedChainIds?: readonly string[];
  fallbackChainId?: string | null;
  networks?: Networks | null;
  padChainIds?: readonly string[];
}
export function getTopNetworks(
  positions: FungiblePosition[],
  ensureChainId: string | null | undefined,
  extraChainId: string | null | undefined,
  options: TopNetworksOptions = {},
): TopNetworksEntry[] {
  const counts = new Map<string, TopNetworksEntry & { count: number }>();
  positions.forEach(({ chain }) => {
    const known = counts.get(chain.id);
    if (known) known.count++;
    else counts.set(chain.id, { chainId: chain.id, name: chain.name, iconUrl: chain.iconUrl, count: 1 });
  });
  const lookup = (id: string): TopNetworksEntry | null => {
    const item = counts.get(id);
    if (item) return { chainId: id, name: item.name, iconUrl: item.iconUrl };
    const network = options.networks?.getByNetworkId(createChain(id));
    return network ? { chainId: id, name: network.name, iconUrl: network.iconUrl ?? '' } : null;
  };
  const limit = options.limit ?? 10;
  let result = [...counts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map(({ chainId, name, iconUrl }) => ({ chainId, name, iconUrl }));
  const add = (id: string | null | undefined) => {
    if (!id || result.some(({ chainId }) => chainId === id)) return;
    const entry = lookup(id);
    if (entry) result.push(entry);
  };
  if (!result.length) add(options.fallbackChainId);
  add(ensureChainId);
  add(extraChainId);
  for (const id of options.padChainIds ?? []) {
    if (result.length >= limit) break;
    if (id !== options.pinnedFirstChainId) add(id);
  }
  if (options.pinnedChainIds?.length) {
    const pinned = options.pinnedChainIds
      .filter((id) => id !== options.pinnedFirstChainId)
      .map(lookup)
      .filter((entry): entry is TopNetworksEntry => Boolean(entry));
    const ids = new Set(pinned.map(({ chainId }) => chainId));
    result = [...pinned, ...result.filter(({ chainId }) => !ids.has(chainId))];
  }
  if (options.pinnedFirstChainId) {
    const first = lookup(options.pinnedFirstChainId);
    result = result.filter(({ chainId }) => chainId !== options.pinnedFirstChainId);
    if (first) result.unshift(first);
  }
  return result;
}
export function useTopNetworks(
  positions: FungiblePosition[],
  ensureChainId?: string | null,
  extraChainId?: string | null,
  options: TopNetworksOptions = {},
): TopNetworksEntry[] {
  return useMemo(
    () => getTopNetworks(positions, ensureChainId, extraChainId, options),
    [positions, ensureChainId, extraChainId, options.limit, options.pinnedFirstChainId,
      options.pinnedChainIds, options.fallbackChainId, options.networks, options.padChainIds],
  );
}
