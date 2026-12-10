import type { NFT } from 'src/defi-sdk.types';
import type { NftPosition } from 'src/modules/zerion-api/requests/wallet-get-nft-positions';

export function nftPositionToDefiSdkNft(position: NftPosition): NFT {
  const item = position.nft;
  const media = item.metadata?.content;
  return {
    contract_address: item.contractAddress,
    contract_standard: item.interface === 'ERC1155' ? 'ERC1155' : 'ERC721',
    token_id: item.tokenId,
    chain: item.chain,
    metadata: {
      name: item.metadata?.name ?? item.name ?? '',
      tags: [],
      attributes: [],
      content: media
        ? {
            type: media.type as 'video' | 'image' | 'audio',
            image_url: media.imageUrl ?? undefined,
            image_preview_url: media.imagePreviewUrl ?? undefined,
            audio_url: media.audioUrl ?? undefined,
            video_url: media.videoUrl ?? undefined,
          }
        : undefined,
    },
    collection: {
      id: 0,
      name: item.collection?.name ?? undefined,
      icon_url: item.collection?.iconUrl ?? undefined,
    },
    prices: {},
  } as unknown as NFT;
}
