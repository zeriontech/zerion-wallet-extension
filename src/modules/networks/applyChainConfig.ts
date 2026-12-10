import type { AddEthereumChainParameter } from '../ethereum/types/AddEthereumChainParameter';
import type { NetworkInfo } from './NetworkInfo';
import { getBaseAssetImplementation } from './NetworkInfo';
import { synthesizeExplorer } from './helpers';

export function applyChainConfig(info: NetworkInfo, config: AddEthereumChainParameter | null): NetworkInfo {
  if (!config) return info;
  const home = config.blockExplorerUrls?.[0], rpc = config.rpcUrls[0], native = config.nativeCurrency, implementation = getBaseAssetImplementation(info);
  return {
    ...info, name: config.chainName, iconUrl: config.iconUrls?.[0] || info.iconUrl || null,
    explorer: home ? (info.explorer ? { ...info.explorer, homeUrl: home } : synthesizeExplorer(home)) : info.explorer,
    publicRpcUrl: rpc, rpcUrlUser: rpc,
    baseAsset: { id: info.baseAsset?.id || native.symbol.toLowerCase(), name: native.name, symbol: native.symbol, iconUrl: info.baseAsset?.iconUrl ?? null, implementations: { ...info.baseAsset?.implementations, [info.id]: { address: implementation?.address ?? null, decimals: native.decimals } } },
    hidden: config.hidden ?? info.hidden, testnet: config.is_testnet ?? info.testnet,
  };
}
