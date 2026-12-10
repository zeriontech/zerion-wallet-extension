import React, { forwardRef } from 'react';
import type { NftPosition } from 'src/modules/zerion-api/requests/wallet-get-nft-positions';

type Props = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> & {
  position: NftPosition | null;
  onClick: () => void;
};

export const NftSelectorButton = forwardRef<HTMLButtonElement, Props>(function NftSelectorButton(
  { position, onClick, ...props },
  ref,
) {
  const nft = position?.nft;
  const text = nft
    ? nft.name || nft.metadata.name || nft.collection.name || `#${nft.tokenId}`
    : 'Select NFT';
  return <button {...props} ref={ref} type="button" onClick={(event) => { event.stopPropagation(); onClick(); }}>{text}</button>;
});
