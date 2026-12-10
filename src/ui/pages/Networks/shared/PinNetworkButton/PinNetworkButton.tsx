import React from 'react';
import { useMutation } from '@tanstack/react-query';
import { createChain } from 'src/modules/networks/Chain';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { Networks } from 'src/modules/networks/Networks';
import { updateNetworks } from 'src/modules/networks/networks-store.client';
import { walletPort } from 'src/ui/shared/channels';
import * as styles from './styles.module.css';
export const pinButtonStyles = styles;
export function usePinNetworkMutation() {
  return useMutation({
    mutationFn: async ({ chain, pin }: { chain: string; pin: boolean }) => {
      await walletPort.request(pin ? 'pinEthereumChain' : 'unpinEthereumChain', { chain });
      await updateNetworks();
    },
  });
}
export function useSetPinnedNetworksMutation() {
  return useMutation({
    mutationFn: async (chains: string[]) => {
      await walletPort.request('setPinnedEthereumChains', { chains });
      await updateNetworks();
    },
  });
}
export function PinNetworkButton({
  chain,
  pinned,
}: {
  chain: string;
  pinned: boolean;
  kind?: 'row' | 'title';
}) {
  const mutation = usePinNetworkMutation();
  return (
    <button
      type="button"
      title={pinned ? 'Unpin network' : 'Pin network'}
      aria-pressed={pinned}
      onClick={() => mutation.mutate({ chain, pin: !pinned })}
    >
      {pinned ? 'Unpin' : 'Pin'}
    </button>
  );
}
export function renderPinNetworkAction(networks: Networks) {
  return (network: NetworkInfo) =>
    Networks.isEip155(network) ? (
      <PinNetworkButton chain={network.id} pinned={networks.isPinned(createChain(network.id))} />
    ) : null;
}
