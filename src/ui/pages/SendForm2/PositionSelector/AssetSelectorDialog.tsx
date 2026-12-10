import React, { useState } from 'react';
import type { Networks } from 'src/modules/networks/Networks';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import { TokensPanel } from './TokensPanel';
import { NftsPanel } from './NftsPanel';

export type AssetSelectorMode = 'tokens' | 'nfts';

export function AssetSelectorDialog(props: {
  open: boolean;
  onClose: () => void;
  defaultMode: AssetSelectorMode;
  address: string;
  positions: FungiblePosition[];
  networks: Networks;
  nftChainsDistribution: Record<string, number>;
  isPortfolioLoading: boolean;
  selectedNftId: string | null;
  defaultTokensNetwork: string | null;
  defaultNftsNetwork: string | null;
  onTokensNetworkChange: (chainId: string | null) => void;
  onNftsNetworkChange: (chainId: string | null) => void;
  onSelectFungible: (chainId: string, fungibleId: string) => void;
  onSelectNft: (nftId: string, chainId: string) => void;
}) {
  const [mode, setMode] = useState(props.defaultMode);
  if (!props.open) return null;
  return <div role="dialog" aria-label="Select Asset">
    <button type="button" onClick={() => setMode('tokens')}>Tokens</button>
    <button type="button" onClick={() => setMode('nfts')}>NFTs</button>
    {mode === 'tokens' ? <TokensPanel open address={props.address} positions={props.positions} networks={props.networks} defaultSelectedNetwork={props.defaultTokensNetwork} onSelectedNetworkChange={props.onTokensNetworkChange} onSelect={(position) => { props.onSelectFungible(position.chain.id, position.fungible.id); props.onClose(); }} />
      : <NftsPanel open address={props.address} networks={props.networks} nftChainsDistribution={props.nftChainsDistribution} isPortfolioLoading={props.isPortfolioLoading} selectedNftId={props.selectedNftId} defaultSelectedNetwork={props.defaultNftsNetwork} onSelectedNetworkChange={props.onNftsNetworkChange} onSelect={(position) => { props.onSelectNft(position.nft.id, position.chain.id); props.onClose(); }} />}
  </div>;
}
