import type { ChainFullInfo, ChainSpecification } from '../zerion-api/types/ChainFullInfo';
import type { Fungible } from '../zerion-api/types/Fungible';

export type ChainBaseAsset = Pick<Fungible, 'id' | 'name' | 'symbol' | 'iconUrl' | 'implementations'>;
export type NetworkInfo = Omit<ChainFullInfo, 'baseAsset'> & {
  baseAsset?: ChainBaseAsset | null;
  hidden?: boolean;
  rpcUrlUser?: string;
};
export type NetworkInfoEip155 = NetworkInfo & { specification: ChainSpecification & { eip155: NonNullable<ChainSpecification['eip155']> } };
export const getBaseAssetImplementation = (network: Pick<NetworkInfo, 'id' | 'baseAsset'>) => network.baseAsset?.implementations[network.id];
export const getBaseAssetDecimals = (network: Pick<NetworkInfo, 'id' | 'baseAsset'>) => getBaseAssetImplementation(network)?.decimals;
