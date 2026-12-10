import { ZerionAPI } from '../zerion-api/zerion-api.client'; import { NetworksStore } from './networks-store';
const local = async () => ({ ethereumChainConfigs: [], visitedChains: [], pinnedChains: [] });
export const mainNetworksStore = new NetworksStore({ networks: null }, { getOtherNetworkData: local, getApiClient: () => ZerionAPI, source: 'mainnet' });
export const testenvNetworksStore = new NetworksStore({ networks: null }, { getOtherNetworkData: local, getApiClient: () => ZerionAPI, source: 'testnet' });
export async function getNetworksStore() { return mainNetworksStore; }
export async function updateNetworks() { await Promise.all([mainNetworksStore.update(), testenvNetworksStore.update()]); }
