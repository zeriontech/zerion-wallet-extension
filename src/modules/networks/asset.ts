import BigNumber from 'bignumber.js';
import type { Asset } from '../../defi-sdk.types';
import type { Chain } from './Chain';

export const getAssetImplementationInChain = ({ asset, chain }: { asset?: Pick<Asset, 'implementations'>; chain: Chain }) => asset?.implementations?.[String(chain)];
export const getDecimals = ({ asset, chain }: { asset: Pick<Asset, 'implementations'> & { decimals?: number }; chain: Chain }) => getAssetImplementationInChain({ asset, chain })?.decimals || asset.decimals || 18;
export const getAddress = ({ asset, chain }: { asset?: Asset; chain: Chain }): string | null | undefined => getAssetImplementationInChain({ asset, chain })?.address;
export const getCommonQuantity = ({ asset, chain, baseQuantity }: { asset: Asset; chain: Chain; baseQuantity: BigNumber.Value }) => new BigNumber(baseQuantity).shiftedBy(-getDecimals({ asset, chain }));
export const getBaseQuantity = ({ asset, chain, commonQuantity }: { asset: Asset; chain: Chain; commonQuantity: BigNumber.Value }) => new BigNumber(commonQuantity).shiftedBy(getDecimals({ asset, chain }));
