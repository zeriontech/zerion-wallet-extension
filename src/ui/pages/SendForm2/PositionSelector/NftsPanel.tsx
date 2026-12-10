import React from 'react';
import type { Networks } from 'src/modules/networks/Networks';
import type { NftPosition } from 'src/modules/zerion-api/requests/wallet-get-nft-positions';

export function NftsPanel({ onSelect }: {
  address: string;
  networks: Networks;
  nftChainsDistribution: Record<string, number>;
  isPortfolioLoading: boolean;
  selectedNftId: string | null;
  defaultSelectedNetwork: string | null;
  onSelectedNetworkChange: (chainId: string | null) => void;
  onSelect: (position: NftPosition) => void;
  open: boolean;
}) {
  return <div data-testid="nft-selector" data-select={Boolean(onSelect)} />;
}
