import type { DepositQuote } from 'src/modules/zerion-api/types/DepositFlow';

export interface OutputAssetPreview {
  symbol: string;
  iconUrl: string | null;
  chainName: string;
  chainIconUrl: string | null;
}

export function useOutputAssetPreview({ outputFungibleId, outputChain, quote }: {
  address: string;
  outputFungibleId: string | undefined;
  outputChain: string | undefined;
  quote: DepositQuote | null;
}): OutputAssetPreview | null {
  if (!outputFungibleId || !outputChain || !quote || quote.asset.id !== outputFungibleId || quote.chain.id !== outputChain) return null;
  return { symbol: quote.asset.symbol, iconUrl: quote.asset.iconUrl, chainName: quote.chain.name, chainIconUrl: quote.chain.iconUrl };
}
