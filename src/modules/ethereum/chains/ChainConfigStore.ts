import { PersistentStore } from '../../persistent-store';
import type { AddEthereumChainParameter } from '../types/AddEthereumChainParameter';
import type { ChainConfig, EthereumChainConfig } from './types';
import { isCustomNetworkId, remapPinnedChains } from './helpers';
import { upgrades } from './versions';
import { upgradeRecord } from '../../../shared/type-utils/versions';
import { equal } from '../../fast-deep-equal';
import { getNetworkByChainId, type NetworksApiParams } from '../../networks/networks-api';
import { BACKEND_NETWORK_ORIGIN } from './constants';
import { INTERNAL_ORIGIN } from '../../../background/constants';
class ChainConfigStore extends PersistentStore<ChainConfig> {
  static initialState: ChainConfig = { version: 3, ethereumChainConfigs: [], visitedChains: [] };
  private networksApiParams: NetworksApiParams | null = null;
  constructor(initial: ChainConfig, key: string) { super(initial, key, { retrieve: async (storageKey) => { const saved = await PersistentStore.readSavedState<any>(storageKey); return saved ? upgradeRecord(saved, upgrades) : undefined; } }); void this.ready().then(() => this.checkChainsForUpdates()); }
  addVisitedChain(chain: { toString(): string }) { const id = chain.toString(); if (isCustomNetworkId(id)) return; this.setState((state) => ({ ...state, visitedChains: [...new Set([...(state.visitedChains || []), id])] })); }
  removeVisitedChain(chain: { toString(): string }) { const id = chain.toString(); this.setState((state) => ({ ...state, visitedChains: (state.visitedChains || []).filter((item) => item !== id), pinnedChains: state.pinnedChains?.filter((item) => item !== id) })); }
  pinChain(chain: { toString(): string }) { const id = chain.toString(); this.setState((state) => ({ ...state, pinnedChains: [...new Set([...(state.pinnedChains || []), id])] })); }
  unpinChain(chain: { toString(): string }) { const id = chain.toString(); this.setState((state) => ({ ...state, pinnedChains: state.pinnedChains?.filter((item) => item !== id) })); }
  setPinnedChains(chains: string[]) { this.setState((state) => ({ ...state, pinnedChains: [...new Set(chains)] })); }
  addEthereumChain(value: AddEthereumChainParameter, { origin, id, prevId }: { origin: string; id: string; prevId: string | null }): EthereumChainConfig { const oldId = prevId || id, state = this.getState(), previous = state.ethereumChainConfigs.find((item) => item.id === oldId), preservedOrigin = previous?.origin && previous.origin !== BACKEND_NETWORK_ORIGIN && previous.origin !== INTERNAL_ORIGIN ? previous.origin : origin, priorIds = previous?.previousIds || null, previousIds = oldId !== id && !priorIds?.includes(oldId) ? [...(priorIds || []), oldId] : priorIds, now = Date.now(), entry = { origin: preservedOrigin, created: previous?.created ?? now, updated: now, value, id, previousIds } as EthereumChainConfig; if (previous && previous.origin === entry.origin && equal(previous.value, value)) return previous; const entries = state.ethereumChainConfigs.slice(), index = entries.findIndex((item) => item.id === oldId); if (index < 0) entries.push(entry); else entries[index] = entry; this.setState({ ...state, ethereumChainConfigs: entries, pinnedChains: oldId === id ? state.pinnedChains : remapPinnedChains(state.pinnedChains, new Map([[oldId,id]])) }); return entry; }
  removeEthereumChain(chain: { toString(): string }) { const id = chain.toString(); this.setState((state) => ({ ...state, ethereumChainConfigs: state.ethereumChainConfigs.filter((item) => item.id !== id), pinnedChains: isCustomNetworkId(id) ? state.pinnedChains?.filter((item) => item !== id) : state.pinnedChains })); this.addVisitedChain(chain); }
  setNetworksApiParams(params: NetworksApiParams) { const changed = this.networksApiParams?.source !== params.source; this.networksApiParams = params; if (changed) void this.checkChainsForUpdates(); }
  private async checkChainsForUpdates() { const state = this.getState(); if (!state.ethereumChainConfigs.length) return; const entries: EthereumChainConfig[] = [], changes = new Map<string,string>(); for (const config of state.ethereumChainConfigs) { if (!this.networksApiParams || !isCustomNetworkId(config.id)) { entries.push(config); continue; } try { const network = await getNetworkByChainId(config.value.chainId, this.networksApiParams); if (!network) throw new Error('Network not found'); const value = { ...config.value } as AddEthereumChainParameter & { is_testnet?: boolean }; delete value.is_testnet; if (network.id !== config.id) changes.set(config.id, network.id); entries.push({ ...config, id: network.id, value }); } catch { entries.push(config); } } this.setState((current) => ({ ...current, ethereumChainConfigs: entries, pinnedChains: remapPinnedChains(current.pinnedChains, changes) })); }
}
export const chainConfigStore = new ChainConfigStore(ChainConfigStore.initialState, 'chain-configs');
