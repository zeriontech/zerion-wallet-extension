import type { AddEthereumChainParameter } from '../ethereum/types/AddEthereumChainParameter';
import { toCustomNetworkId } from '../ethereum/chains/helpers';
import type { ChainExplorer } from '../zerion-api/types/ChainFullInfo';
import type { NetworkInfo } from './NetworkInfo';
import { getBaseAssetImplementation } from './NetworkInfo';
import { Networks } from './Networks';

export function synthesizeExplorer(homeUrl: string): ChainExplorer {
  const home = homeUrl.replace(/\/+$/, '');
  let name = home;
  try { name = new URL(home).hostname; } catch {}
  return { name, homeUrl: home, txUrl: `${home}/tx/{HASH}`, addressUrl: `${home}/address/{ADDRESS}`, tokenUrl: `${home}/token/{ADDRESS}` };
}

export function toNetworkInfo(value: AddEthereumChainParameter, maybeId: string | null): NetworkInfo {
  if (!value.rpcUrls) throw new Error('RPC URL should be defined in network config');
  if (!value.chainId) throw new Error('chainId should be defined in network config');
  const id = maybeId ?? toCustomNetworkId(value.chainId), rpc = value.rpcUrls[0] ?? '', symbol = value.nativeCurrency?.symbol ?? '';
  return {
    id, name: value.chainName, iconUrl: value.iconUrls?.[0] || null, testnet: Boolean(value.is_testnet),
    specification: { eip155: { chainId: Number(value.chainId) } },
    explorer: value.blockExplorerUrls?.[0] ? synthesizeExplorer(value.blockExplorerUrls[0]) : null,
    baseAsset: { id: symbol.toLowerCase(), name: value.nativeCurrency?.name ?? '', symbol, iconUrl: null, implementations: { [id]: { address: null, decimals: value.nativeCurrency?.decimals ?? 18 } } },
    flags: { supportsSending: true, supportsTrading: false, supportsBridging: false, supportsActions: false, supportsNftPositions: false, supportsPositions: false, supportsSponsoredTransactions: false, supportsGasPrices: false, supportsSimulations: false },
    rpcUrl: rpc, publicRpcUrl: rpc, rpcUrlUser: rpc, hidden: value.hidden,
  };
}

export function toAddEthereumChainParameter(item: NetworkInfo): AddEthereumChainParameter {
  const implementation = getBaseAssetImplementation(item), rpc = item.rpcUrlUser || item.rpcUrl || item.publicRpcUrl;
  return {
    rpcUrls: rpc ? [rpc] : [],
    nativeCurrency: { symbol: item.baseAsset?.symbol || '<unknown>', decimals: (implementation?.decimals || NaN) as 18, name: item.baseAsset?.name || '<unknown>' },
    chainId: Networks.getChainId(item), chainName: item.name,
    blockExplorerUrls: item.explorer?.homeUrl ? [item.explorer.homeUrl] : [],
    iconUrls: item.iconUrl ? [item.iconUrl] : [], hidden: item.hidden, is_testnet: item.testnet,
  };
}
