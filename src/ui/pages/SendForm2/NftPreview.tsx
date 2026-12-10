import React from 'react';
import type { NftPosition } from 'src/modules/zerion-api/requests/wallet-get-nft-positions';

export function NftPreview({
  position,
  isLoading,
}: {
  position: NftPosition | null | undefined;
  isLoading: boolean;
}) {
  if (isLoading || !position) return null;
  const nft = position.nft;
  const name = nft.name || nft.metadata.name || `#${nft.tokenId}`;
  return <img src={nft.previewUrl ?? undefined} alt={`${name} image`} width={46} height={46} />;
}
