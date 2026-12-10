import React from 'react';
export function NFTAnchor({ nft, address, children, ...props }: any) { return <a href={nft?.url ?? (address ? `#${address}` : undefined)} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>; }
export function NFTLink({ nft, style }: any) { return <NFTAnchor nft={nft} style={style}>{nft?.name ?? nft?.tokenId}</NFTAnchor>; }
