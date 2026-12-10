import type { Asset } from '../../defi-sdk.types';
import type { AddEthereumChainParameter } from '../ethereum/types/AddEthereumChainParameter';
import type { EthereumChainConfig } from '../ethereum/chains/types';
import type { BlockchainType } from '../../shared/wallet/classifiers';
import type { ChainFlags } from '../zerion-api/types/ChainFullInfo';
import type { ChainId } from '../ethereum/transactions/ChainId';
import { normalizeChainId } from '../../shared/normalizeChainId';
import { applyChainConfig } from './applyChainConfig';
import { createChain, type Chain } from './Chain';
import { getAddress } from './asset';
import { getBaseAssetImplementation, type NetworkInfo, type NetworkInfoEip155 } from './NetworkInfo';
import { UnsupportedNetwork } from './errors';
import { maybeProxyRpcUrl } from './rpcUrl';

type SupportsFlags = 'trading' | 'sending' | 'bridging' | 'actions' | 'positions' | 'nftPositions' | 'sponsoredTransactions' | 'gasPrices' | 'simulations';
export interface NetworkConfigMetaData { created: number; updated: number; origin: string }
const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export class Networks {
  private networks: NetworkInfo[];
  private byId: Record<string, NetworkInfo | undefined> = {};
  private byChainId: Record<string, NetworkInfo | undefined> = {};
  private aliases: Record<string, string> = {};
  private configs: EthereumChainConfig[];
  private visited: Set<string>;
  private pinned: string[];

  static isEip155<T extends Partial<NetworkInfo>>(network: T): network is T & NetworkInfoEip155 { return network.specification?.eip155 != null; }
  static getChainId<T extends Partial<NetworkInfo>>(network: T) {
    if (!Networks.isEip155(network)) throw new Error(`Network is not eip-155: ${network.id}`);
    return normalizeChainId(network.specification.eip155.chainId);
  }
  static getEcosystem(network: NetworkInfo): BlockchainType {
    if (Networks.isEip155(network)) return 'evm';
    if (network.id === 'solana') return 'solana';
    throw new Error(`Cannot infer ecosystem of ${network.id} (${network.name})`);
  }
  static predicate(standard: BlockchainType | null, network: NetworkInfo) { return standard === 'solana' ? network.specification.solana != null : standard === 'evm' ? Networks.isEip155(network) : true; }
  static isSupportedEcosystem(network: NetworkInfo) { return Networks.isEip155(network) || network.id === 'solana'; }
  static getName(network: NetworkInfo) { return network.name || title(network.id); }

  constructor({ networks, ethereumChainConfigs, visitedChains, pinnedChains = [] }: { networks: NetworkInfo[]; ethereumChainConfigs: EthereumChainConfig[]; visitedChains: string[]; pinnedChains?: string[] }) {
    const values = Object.fromEntries(ethereumChainConfigs.map((x) => [x.id, x.value]));
    this.networks = networks.map((x) => applyChainConfig(x, values[x.id] ?? null)).filter(Networks.isSupportedEcosystem);
    if (typeof process !== 'undefined' && process.env.FEATURE_SOLANA === 'off') this.networks = this.networks.filter(Networks.isEip155);
    this.configs = ethereumChainConfigs;
    this.visited = new Set(visitedChains);
    this.pinned = pinnedChains;
    for (const network of this.networks) {
      this.byId[network.id] = network;
      if (Networks.isEip155(network)) this.byChainId[Networks.getChainId(network)] = network;
    }
    for (const config of ethereumChainConfigs) for (const old of config.previousIds ?? []) this.aliases[old] = config.id;
  }

  getByNetworkId(chain: Chain) { const id = String(chain); return this.byId[id] ?? this.byId[this.aliases[id]]; }
  getNetworkByName(chain: Chain) { return this.getByNetworkId(chain); }
  isSavedLocallyChain(chain: Chain) { return this.configs.some((x) => x.id === String(chain)); }
  isVisitedChain(chain: Chain) { return this.visited.has(String(chain)); }
  isPinned(chain: Chain) { return this.pinned.includes(this.getByNetworkId(chain)?.id ?? String(chain)); }
  getPinnedChainIds() { return [...this.pinned]; }
  getPinnedNetworks(standard: BlockchainType | 'all' = 'all') { return this.pinned.map((x) => this.getByNetworkId(createChain(x))).filter((x): x is NetworkInfo => Boolean(x)).filter((x) => Networks.predicate(standard === 'all' ? null : standard, x)); }
  getNetworks() { return this.networks; }
  getEvmNetworks() { return this.networks.filter(Networks.isEip155); }
  getNetworksCollection() { return this.byId; }
  getMainnets() { return this.networks.filter((x) => !x.testnet); }
  getDefaultNetworks(standard: BlockchainType | 'all') {
    return this.networks.filter((network) => (standard === 'all' || Networks.predicate(standard, network)) && (standard === 'solana' || this.supports('positions', createChain(network.id)) || this.isSavedLocallyChain(createChain(network.id)) || this.isVisitedChain(createChain(network.id))));
  }
  getNetworksMetaData(): Record<string, NetworkConfigMetaData | undefined> { return Object.fromEntries(this.configs.map((x) => [x.id, x as unknown as NetworkConfigMetaData])); }
  getChainId(chain: Chain) { const network = this.getByNetworkId(chain); return network && Networks.isEip155(network) ? Networks.getChainId(network) : null; }
  getNativeAssetIdsForTrading() { return this.networks.flatMap((x) => x.flags.supportsTrading && x.baseAsset ? [x.baseAsset.id] : []); }
  getChainName(chain: Chain) { return this.getByNetworkId(chain)?.name || title(String(chain)); }
  getNetworkById(chainId: ChainId) { const network = this.byChainId[chainId]; if (!network) throw new UnsupportedNetwork(`Unsupported network id: ${chainId}`); return network; }
  hasNetworkById(chainId: ChainId) { return Boolean(this.byChainId[chainId]); }
  getChainById(chainId: ChainId) { return createChain(this.getNetworkById(chainId).id); }
  getChainNameById(chainId: ChainId) { return this.getChainName(this.getChainById(chainId)); }
  getExplorerHomeUrlByName(chain: Chain) { return this.getByNetworkId(chain)?.explorer?.homeUrl; }
  getExplorerTxUrlById(chainId: ChainId, hash: string) { return this.byChainId[chainId]?.explorer?.txUrl.replace('{HASH}', hash); }
  getExplorerTxUrlByName(chain: Chain, hash: string) { return this.getByNetworkId(chain)?.explorer?.txUrl.replace('{HASH}', hash); }
  static getExplorerAddressUrl(network: NetworkInfo | undefined, address: string) { return network?.explorer?.addressUrl.replace('{ADDRESS}', address); }
  getExplorerAddressUrlByName(chain: Chain, address: string) { return Networks.getExplorerAddressUrl(this.getByNetworkId(chain), address); }
  getExplorerTokenUrlByName(chain: Chain, address: string) { return this.getByNetworkId(chain)?.explorer?.tokenUrl.replace('{ADDRESS}', address); }
  getExplorerNameByChainName(chain: Chain) { return this.getByNetworkId(chain)?.explorer?.name; }
  static supports(purpose: SupportsFlags, network: NetworkInfo) { return Boolean(network.flags[`supports${title(purpose)}` as keyof ChainFlags]); }
  supports(purpose: SupportsFlags, chain: Chain) { const network = this.getByNetworkId(chain); return Boolean(network && Networks.supports(purpose, network)); }
  static isNativeAsset(asset: Asset, network: NetworkInfo) { const native = getBaseAssetImplementation(network); return Boolean(native) && getAddress({ asset, chain: createChain(network.id) }) === native?.address; }
  isNativeAsset(asset: Asset, chainId: ChainId) { return Networks.isNativeAsset(asset, this.getNetworkById(chainId)); }
  isNativeAddress(address: string | null, chainId: ChainId) { const native = getBaseAssetImplementation(this.getNetworkById(chainId)); if (!native) throw new Error(`Native asset is not defined for: ${chainId}`); return address === native.address; }
  static getNetworkRpcUrlInternal(network: NetworkInfo) { return Networks.rpc(network, true); }
  static getRpcUrlPublic(network: NetworkInfo) { return Networks.rpc(network, false); }
  private static rpc(network: NetworkInfo, internal: boolean) { const url = network.rpcUrlUser || (internal ? network.rpcUrl || network.publicRpcUrl : network.publicRpcUrl || network.rpcUrl); if (!url) throw new Error(`Network url missing: ${network.id}`); return maybeProxyRpcUrl(url, typeof process === 'undefined' ? undefined : process.env.RPC_PROXY_URL); }
  getRpcUrlInternal(chain: Chain) { const network = this.getByNetworkId(chain); if (!network) throw new Error(`Cannot find network: ${chain}`); return Networks.getNetworkRpcUrlInternal(network); }
  getRpcUrlPublic(chain: Chain) { const network = this.getByNetworkId(chain); if (!network) throw new Error(`Cannot find network: ${chain}`); return Networks.getRpcUrlPublic(network); }
  hasMatchingConfig(config: AddEthereumChainParameter) { const id = normalizeChainId(config.chainId); if (!this.hasNetworkById(id)) return false; return new URL(this.getRpcUrlInternal(this.getChainById(id))).toString() === new URL(config.rpcUrls[0]).toString(); }
}
