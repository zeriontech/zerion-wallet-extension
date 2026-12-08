import { createChain } from 'src/modules/networks/Chain';
import type { Networks } from 'src/modules/networks/Networks';
import { NetworkId } from 'src/modules/networks/NetworkId';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import { getAddressType } from 'src/shared/wallet/classifiers';
import { CLEARED_NETWORK_FEE_OVERRIDES } from 'src/ui/shared/forms/networkFeeConfiguration';
import type { SwapFormState2 } from './types';

/**
 * A chain can host either side of a swap or bridge only while its network is
 * known and the backend still supports trading or bridging on it. Networks get
 * sunset; persisted form state and balances must not keep them selectable after
 * that, or the form requests quotes and gas prices for a chain that no longer
 * answers.
 */
export function isSwapChainSupported(
  networks: Networks,
  chainId: string | null | undefined,
): boolean {
  if (!chainId) {
    return false;
  }
  const chain = createChain(chainId);
  return networks.supports('trading', chain) || networks.supports('bridging', chain);
}

export function filterSwapPositions(positions: FungiblePosition[], networks: Networks) {
  return positions.filter((position) => isSwapChainSupported(networks, position.chain.id));
}

export function getPreferredInputChain({
  address,
  positions,
  networks,
  inputChainId,
}: {
  address: string;
  positions: FungiblePosition[];
  networks: Networks;
  inputChainId?: string;
}): string {
  const swapPositions = filterSwapPositions(positions, networks);
  const chainDistribution = swapPositions.reduce<Record<string, number>>((acc, position) => {
    acc[position.chain.id] = (acc[position.chain.id] || 0) + (position.amount.value || 0);
    return acc;
  }, {});
  if (inputChainId && chainDistribution[inputChainId]) {
    return inputChainId;
  }
  const sortedChains = Object.keys(chainDistribution).sort(
    (a, b) => (chainDistribution[b] || 0) - (chainDistribution[a] || 0),
  );
  if (sortedChains.length) {
    return sortedChains[0];
  }
  return getAddressType(address) === 'evm' ? NetworkId.Ethereum : NetworkId.Solana;
}

/**
 * Drops chain-bound form state that points at a network which is no longer
 * available for swap/bridge. Deleting the keys (instead of setting them to
 * `undefined`) matters: the caller spreads the result over defaults, and an
 * explicit `undefined` would override them.
 */
export function dropUnsupportedSwapChains(
  state: Partial<SwapFormState2>,
  networks: Networks,
): Partial<SwapFormState2> {
  const removeInput = state.inputChain != null && !isSwapChainSupported(networks, state.inputChain);
  const removeOutput =
    state.outputChain != null && !isSwapChainSupported(networks, state.outputChain);
  if (!removeInput && !removeOutput) {
    return state;
  }
  const next = { ...state };
  if (removeInput) {
    delete next.inputChain;
    delete next.inputFungibleId;
    delete next.inputAmount;
    delete next.inputAmountIsMax;
    Object.assign(next, CLEARED_NETWORK_FEE_OVERRIDES);
  }
  if (removeOutput) {
    delete next.outputChain;
    delete next.outputFungibleId;
    // A cross-ecosystem receiver address belongs to the removed destination.
    delete next.to;
    Object.assign(next, CLEARED_NETWORK_FEE_OVERRIDES);
  }
  return next;
}
