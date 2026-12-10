import type { PendingAction, Transfer } from 'src/modules/zerion-api/requests/wallet-get-actions';
import type { ToasterView } from 'src/ui/components/TransactionSigner/types';

function asset(transfer: Transfer) {
  return {
    symbol: transfer.fungible?.symbol ?? transfer.nft?.metadata?.name ?? 'Token',
    iconUrl: transfer.fungible?.iconUrl ?? transfer.nft?.metadata?.content?.imagePreviewUrl ?? null,
  };
}

export function getPendingActionToasterView(item: PendingAction): ToasterView | undefined {
  const transfers = item.content?.transfers ?? [];
  const outgoing = transfers.find(({ direction }) => direction === 'out');
  const incoming = transfers.find(({ direction }) => direction === 'in');
  const start = item.acts[0]?.transaction.chain ?? item.transaction?.chain;
  const end = item.acts.at(-1)?.transaction.chain ?? start;
  if (outgoing && incoming) return {
    kind: start?.id === end?.id ? 'swap' : 'bridge',
    sent: asset(outgoing), received: asset(incoming), receivedChain: { iconUrl: end?.iconUrl ?? null },
  };
  const approval = item.content?.approvals?.[0];
  if (approval && !outgoing) return {
    kind: 'approve',
    token: { symbol: approval.fungible?.symbol ?? approval.collection?.name ?? '', iconUrl: approval.fungible?.iconUrl ?? approval.collection?.iconUrl ?? null },
    chain: { iconUrl: start?.iconUrl ?? null },
  };
  if (!outgoing) return undefined;
  return {
    kind: 'send', token: asset(outgoing), chain: { iconUrl: start?.iconUrl ?? null },
    recipient: { address: item.label?.wallet?.address ?? '' }, isNft: Boolean(outgoing.nft),
  };
}
