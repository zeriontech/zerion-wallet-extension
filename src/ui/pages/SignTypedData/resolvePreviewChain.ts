import {
  isCanonicalSafeTx,
  parseSafeTxChainId,
} from 'src/modules/ethereum/message-signing/canonicalSafeTx';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import type { ChainId } from 'src/modules/ethereum/transactions/ChainId';
import type { Chain } from 'src/modules/networks/Chain';
import type { Networks } from 'src/modules/networks/Networks';

/**
 * - `domain`: the EIP-712 domain names a network the wallet knows
 * - `fallback`: the domain names no network, so the signature is not bound to
 *   one and the preview keeps the chain the dapp has selected for its origin
 * - `unsupported`: the domain names a network the wallet does not know. The
 *   origin chain is only there to render the page; the signature must not be
 *   checked against it.
 */
export type PreviewChainSource = 'domain' | 'fallback' | 'unsupported';

export interface ResolvedPreviewChain {
  chain: Chain;
  source: PreviewChainSource;
  /** The chain id in the domain; null when it is missing or malformed */
  domainChainId: ChainId | null;
}

export function getDomainChainId(typedData: TypedData): ChainId | null {
  return parseSafeTxChainId(typedData.domain?.chainId);
}

/**
 * The chain a signature preview should render and simulate on, plus where it
 * came from.
 *
 * A signature with a chain id in its EIP-712 domain is only valid on that
 * chain, which can differ from the chain the dapp currently has selected for
 * its origin. A check made on another chain says nothing about it.
 */
export function resolvePreviewChain({
  typedData,
  fallbackChain,
  networks,
}: {
  typedData: TypedData;
  fallbackChain: Chain;
  networks: Pick<Networks, 'hasNetworkById' | 'getChainById'>;
}): ResolvedPreviewChain {
  if (typedData.domain?.chainId == null) {
    return { chain: fallbackChain, source: 'fallback', domainChainId: null };
  }
  const domainChainId = getDomainChainId(typedData);
  if (domainChainId == null || !networks.hasNetworkById(domainChainId)) {
    return { chain: fallbackChain, source: 'unsupported', domainChainId };
  }
  return { chain: networks.getChainById(domainChainId), source: 'domain', domainChainId };
}

/** Whether the page should name the network of the signature */
export function shouldShowPreviewNetwork({
  typedData,
  preview,
  fallbackChain,
}: {
  typedData: TypedData;
  preview: ResolvedPreviewChain;
  fallbackChain: Chain;
}) {
  return (
    preview.source === 'domain' &&
    (preview.chain.toString() !== fallbackChain.toString() || isCanonicalSafeTx(typedData))
  );
}

/**
 * Text for a signature that belongs to a network other than the one the site
 * is connected to. A Safe owner normally signs for the chain of the Safe, so
 * for a canonical SafeTx on a known chain the network row is enough.
 */
export function getPreviewChainNotice({
  typedData,
  preview,
  fallbackChain,
  networks,
}: {
  typedData: TypedData;
  preview: ResolvedPreviewChain;
  fallbackChain: Chain;
  networks: Pick<Networks, 'getChainName'>;
}): string | null {
  if (preview.source === 'unsupported') {
    const id = preview.domainChainId ? ` (chain ID ${BigInt(preview.domainChainId)})` : '';
    return `This signature is for a network that Zerion does not support${id}.`;
  }
  if (
    preview.source === 'fallback' ||
    preview.chain.toString() === fallbackChain.toString() ||
    isCanonicalSafeTx(typedData)
  ) {
    return null;
  }
  const signatureNetwork = networks.getChainName(preview.chain);
  const siteNetwork = networks.getChainName(fallbackChain);
  return `This signature is for ${signatureNetwork}, but the site is connected to ${siteNetwork}.`;
}
