import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import {
  isCanonicalSafeTx,
  parseSafeTxChainId,
} from 'src/modules/ethereum/message-signing/canonicalSafeTx';
import type { Chain } from 'src/modules/networks/Chain';
import type { Networks } from 'src/modules/networks/Networks';

export type PreviewChainSource = 'domain' | 'fallback';

export interface ResolvedPreviewChain {
  chain: Chain;
  source: PreviewChainSource;
}

export function resolvePreviewChain({
  typedData,
  fallbackChain,
  networks,
}: {
  typedData: TypedData;
  fallbackChain: Chain;
  networks: Pick<Networks, 'hasNetworkById' | 'getChainById'>;
}): ResolvedPreviewChain {
  if (isCanonicalSafeTx(typedData)) {
    const chainId = parseSafeTxChainId(typedData.domain.chainId);
    if (chainId != null && networks.hasNetworkById(chainId)) {
      return { chain: networks.getChainById(chainId), source: 'domain' };
    }
  }
  return { chain: fallbackChain, source: 'fallback' };
}
